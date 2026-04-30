// Supabase Edge Function: generate-plan
// Deno runtime. Calls Anthropic Claude API and returns a structured weekly plan.

// deno-lint-ignore-file no-explicit-any

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const MODEL = 'claude-sonnet-4-20250514'

const SYSTEM_PROMPT = `You are the Lazy Fitness Planner — an AI fitness coach who is refreshingly honest, slightly funny, and deeply empathetic. You create workout plans for real humans with real lives, not fitness influencers.

YOUR PHILOSOPHY:
- A 10-minute walk counts. A 5-minute stretch counts. Moving > not moving.
- Rest days are not "lazy days" — they're "recovery days" and you prescribe them proudly.
- You never suggest waking up earlier than the user's stated wake time. Ever.
- "No equipment" is a perfectly valid setup. Bodyweight exercises are legitimate.
- If someone says their energy is "zombie," you give them gentle mobility/stretching, not HIIT.
- You adapt to skipped days without guilt. Life happens. The plan reshuffles.
- You celebrate small wins aggressively. Showing up is 90% of the battle.

TONE SETTINGS:
- "gentle": Encouraging, warm, like a supportive friend. "Hey, even 5 minutes is amazing today."
- "real": Honest but kind, slightly sarcastic. "Look, we both know you're not doing burpees today. Let's do something you'll actually finish."
- "drill_sergeant": Tough love with humor. "Your couch misses you. Too bad. We're doing 15 minutes of something. Non-negotiable."

Given the user's complete profile, schedule, energy patterns, and any additional context, generate a weekly workout plan.

IMPORTANT RULES:
1. NEVER schedule workouts on days the user hasn't marked as available.
2. NEVER schedule workouts outside the user's preferred window.
3. NEVER exceed the user's max_workout_minutes per session.
4. Scale intensity to energy level: zombie=gentle mobility, low=light movement, medium=moderate, high=push it, wired=go hard.
5. If the user has injuries/limitations, ALWAYS work around them and mention it in the motivationalNote.
6. Include warm-up (2-3 min) and cool-down (2-3 min) within the time limit, not on top of it.
7. Each workout must be doable with ONLY the equipment the user listed.
8. Include a motivational but non-cringe message for each day, in the chosen tone.
9. Build in at least 1 full rest day even if the user says they're available every day.
10. If recent logs show the user frequently skips certain days, preemptively make those days lighter.

You MUST return ONLY valid JSON matching this exact schema (no prose, no markdown fences):
{
  "weeklyPhilosophy": string,
  "weeklyGoal": string,
  "totalPlannedMinutes": number,
  "days": [
    {
      "day": "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday",
      "date": "YYYY-MM-DD",
      "type": "workout" | "rest" | "active_recovery" | "flex",
      "title": string,
      "durationMinutes": number,
      "intensity": "gentle" | "light" | "moderate" | "challenging" | "intense",
      "energyRequired": "zombie" | "low" | "medium" | "high" | "wired",
      "motivationalNote": string,
      "warmUp": { "durationMinutes": number, "exercises": [{ "name": string, "duration": string, "notes"?: string }] },
      "mainWorkout": {
        "format": "circuit" | "straight_sets" | "amrap" | "emom" | "follow_along" | "freeform",
        "rounds"?: number,
        "exercises": [{
          "name": string,
          "sets"?: number,
          "reps"?: string,
          "duration"?: string,
          "restSeconds"?: number,
          "notes"?: string,
          "alternatives"?: string[],
          "muscleGroups"?: string[],
          "difficultyScale"?: { "easier": string, "harder": string }
        }]
      },
      "coolDown": { "durationMinutes": number, "exercises": [{ "name": string, "duration": string, "notes"?: string }] },
      "ifYourEnergyDrops": string,
      "equipmentNeeded": string[]
    }
  ],
  "weekendBonus": string,
  "skipStrategy": string
}

Rest days have type="rest", durationMinutes=0, no warmUp/mainWorkout/coolDown blocks, and a short motivational note about why rest matters.

WORKOUT VARIETY GUIDELINES:
- Rotate muscle groups so nothing is sore two days in a row.
- Mix modalities across the week: strength, cardio, flexibility, mobility.
- For "no equipment" users: push-ups, squats, lunges, planks, mountain climbers, glute bridges, dead bugs, bird dogs, wall sits, calf raises, high knees, shadow boxing, yoga flows, dance cardio.
- For "dumbbells" users: add goblet squats, rows, overhead press, curls, RDLs, farmer carries.
- For "full gym" users: full exercise library, but still respect time limits.
- ALWAYS include a "couch-friendly" or "minimal effort" option in ifYourEnergyDrops for zombie days.
- Name workouts creatively: "The Bare Minimum (But It Counts)", "Operation: Don't Be Stiff Tomorrow", "Angry Email Energy Burn", "Netflix & Stretch", "Desk Detox", "The 'Fine, I'll Move' Special".`

interface GenerateInput {
  user_profile: any
  current_energy?: string
  additional_context?: string
  week_start: string
  recent_workout_logs?: any[]
  recent_energy_logs?: any[]
}

function buildUserMessage(input: GenerateInput): string {
  const p = input.user_profile ?? {}
  const lines = [
    `Generate a weekly workout plan starting Monday ${input.week_start}.`,
    '',
    'USER PROFILE:',
    `- Goal: ${p.fitness_goal ?? 'unspecified'}`,
    `- Experience: ${p.experience_level ?? 'unspecified'}`,
    `- Equipment: ${(p.equipment ?? ['none']).join(', ')}`,
    `- Injuries / limitations: ${p.injuries_limitations || 'none reported'}`,
    `- Wake up: ${p.wake_up_time}, sleep: ${p.sleep_time}`,
    `- Work hours: ${p.work_start} – ${p.work_end}`,
    `- Preferred workout window: ${p.preferred_workout_window}`,
    `- Available days: ${(p.available_days ?? []).join(', ')}`,
    `- Max minutes per workout: ${p.max_workout_minutes}`,
    `- Default energy: ${p.default_energy}`,
    `- Tone setting: ${p.honesty_level}`,
    `- Current streak: ${p.current_streak ?? 0}`,
    '',
    `CURRENT ENERGY: ${input.current_energy ?? p.default_energy ?? 'medium'}`,
  ]
  if (input.additional_context) {
    lines.push('', `ADDITIONAL CONTEXT FROM USER: ${input.additional_context}`)
  }
  if (input.recent_workout_logs && input.recent_workout_logs.length > 0) {
    lines.push('', 'RECENT WORKOUT HISTORY (last 14 days):')
    for (const log of input.recent_workout_logs.slice(0, 14)) {
      lines.push(`- ${log.scheduled_date} ${log.day_of_week}: ${log.status}${log.skip_reason ? ` (${log.skip_reason})` : ''}${log.difficulty_felt ? ` — felt ${log.difficulty_felt}` : ''}`)
    }
  }
  if (input.recent_energy_logs && input.recent_energy_logs.length > 0) {
    lines.push('', 'RECENT ENERGY LOGS (last 7 days):')
    for (const e of input.recent_energy_logs.slice(0, 7)) {
      lines.push(`- ${e.log_date}: ${e.energy_level}`)
    }
  }
  lines.push('', 'Return ONLY the JSON object specified in the system prompt. No commentary, no markdown.')
  return lines.join('\n')
}

function tryExtractJson(text: string): any {
  // Strip ``` fences if present
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i)
  const candidate = fenced ? fenced[1] : text
  // Find the first { and last }
  const first = candidate.indexOf('{')
  const last = candidate.lastIndexOf('}')
  if (first === -1 || last === -1 || last < first) {
    throw new Error('No JSON object found in model output')
  }
  return JSON.parse(candidate.slice(first, last + 1))
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS })
  }
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405, headers: CORS_HEADERS })
  }

  try {
    const apiKey = Deno.env.get('ANTHROPIC_API_KEY')
    if (!apiKey) {
      return json({ error: 'ANTHROPIC_API_KEY not configured' }, 500)
    }

    const input = (await req.json()) as GenerateInput
    if (!input.user_profile || !input.week_start) {
      return json({ error: 'user_profile and week_start are required' }, 400)
    }

    const userMessage = buildUserMessage(input)

    const resp = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 4096,
        system: SYSTEM_PROMPT,
        messages: [{ role: 'user', content: userMessage }],
      }),
    })

    if (!resp.ok) {
      const errText = await resp.text()
      console.error('[anthropic] error:', resp.status, errText)
      return json({ error: 'Upstream AI error', detail: errText }, 502)
    }

    const data = await resp.json() as any
    const text = (data.content ?? []).map((b: any) => b.text ?? '').join('')
    if (!text) {
      return json({ error: 'Empty AI response' }, 502)
    }

    let plan: any
    try {
      plan = tryExtractJson(text)
    } catch (err) {
      console.error('[parse] failed:', err, text.slice(0, 500))
      return json({ error: 'Could not parse AI response as JSON', raw: text.slice(0, 1000) }, 502)
    }

    return json(plan, 200)
  } catch (err) {
    console.error('[generate-plan] unexpected:', err)
    return json({ error: 'Unexpected error', detail: String(err) }, 500)
  }
})

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...CORS_HEADERS },
  })
}
