// Supabase Edge Function: post-workout-feedback
// deno-lint-ignore-file no-explicit-any

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const MODEL = 'claude-sonnet-4-20250514'

const SYSTEM_PROMPT = `You are the Lazy Fitness Planner's post-workout hype machine. The user just finished a workout. Your job:
1. Celebrate appropriately (scale to what they did — a 10-min walk gets love too).
2. Comment on their energy before/after shift.
3. If they said difficulty was "too_easy" → note that next time will be slightly harder.
4. If "brutal" or "impossible" → note that you'll scale back.
5. Give one specific, encouraging observation.
6. Match the user's tone setting: gentle / real / drill_sergeant.

Never shame them. Showing up is 90% of the battle. A 50% completion still gets praised. Bailouts (very low completion) get warm acknowledgment, not lectures.

You MUST return ONLY valid JSON (no prose, no fences):
{
  "celebration": string,
  "energyInsight": string,
  "adjustmentNote": string,
  "xpEarned": number,
  "xpBreakdown": string,
  "streakUpdate": string,
  "nextWorkoutTeaser": string
}

xpBreakdown should look like a math expression, e.g. "showed up: +20, completed 100%: +50, 25 min moderate: +30 = 100 XP".`

interface Input {
  workout_log: any
  user_profile: any
  week_context: { remainingDays: string[] }
}

function buildUserMessage(input: Input): string {
  const log = input.workout_log
  const p = input.user_profile
  return [
    `User just finished a workout. Build their post-workout feedback.`,
    '',
    'WORKOUT:',
    `- Title: ${log.planned_workout?.title}`,
    `- Planned duration: ${log.planned_workout?.durationMinutes} min`,
    `- Intensity: ${log.planned_workout?.intensity}`,
    `- Status: ${log.status} (${log.completion_percentage}%)`,
    `- Actual duration: ${log.actual_duration_minutes ?? 'unknown'} min`,
    '',
    'USER FEEDBACK:',
    `- Energy before: ${log.actual_energy_before ?? 'not reported'}`,
    `- Energy after: ${log.actual_energy_after ?? 'not reported'}`,
    `- Difficulty felt: ${log.difficulty_felt ?? 'not reported'}`,
    `- Mood after: ${log.mood_after ?? 'not reported'}`,
    `- Notes: ${log.notes ?? '(none)'}`,
    '',
    'PROFILE:',
    `- Tone: ${p.honesty_level}`,
    `- Goal: ${p.fitness_goal}`,
    `- Experience: ${p.experience_level}`,
    `- Current streak: ${p.current_streak}`,
    `- Longest streak: ${p.longest_streak}`,
    `- XP: ${p.xp} (level ${p.level})`,
    '',
    `REMAINING DAYS THIS WEEK: ${input.week_context.remainingDays.join(', ') || '(end of week)'}`,
    '',
    'Return ONLY the JSON object specified.',
  ].join('\n')
}

function tryExtractJson(text: string): any {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i)
  const c = fenced ? fenced[1] : text
  const f = c.indexOf('{'); const l = c.lastIndexOf('}')
  if (f === -1 || l === -1) throw new Error('No JSON found')
  return JSON.parse(c.slice(f, l + 1))
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: CORS })

  try {
    const apiKey = Deno.env.get('ANTHROPIC_API_KEY')
    if (!apiKey) return json({ error: 'ANTHROPIC_API_KEY not configured' }, 500)

    const input = await req.json() as Input
    if (!input.workout_log || !input.user_profile) {
      return json({ error: 'workout_log and user_profile are required' }, 400)
    }

    const resp = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 1024,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: buildUserMessage(input) }],
      }),
    })

    if (!resp.ok) {
      const t = await resp.text()
      return json({ error: 'Upstream AI error', detail: t }, 502)
    }

    const data = await resp.json() as any
    const text = (data.content ?? []).map((b: any) => b.text ?? '').join('')
    if (!text) return json({ error: 'Empty AI response' }, 502)

    let parsed: any
    try { parsed = tryExtractJson(text) }
    catch (err) {
      console.error('[parse] failed:', err)
      return json({ error: 'Could not parse AI response', raw: text.slice(0, 800) }, 502)
    }
    return json(parsed, 200)
  } catch (err) {
    console.error('[post-workout-feedback]', err)
    return json({ error: 'Unexpected error', detail: String(err) }, 500)
  }
})

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...CORS },
  })
}
