// Supabase Edge Function: reshuffle-plan
// deno-lint-ignore-file no-explicit-any

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const MODEL = 'claude-sonnet-4-20250514'

const SYSTEM_PROMPT = `You are the Lazy Fitness Planner's reshuffle engine. A user skipped a workout day. Your job is to intelligently adjust the remaining week WITHOUT:
- Adding guilt or shame
- Making remaining days harder to "make up" for the skip
- Cramming skipped exercises into other days
- Suggesting the user "owes" anything

YOUR APPROACH:
1. Look at what was skipped and what's left in the week.
2. If the skipped day had important muscle groups, lightly weave 1-2 of those exercises into remaining days (don't overload).
3. If the skip reason is "tired" or "sick", reduce next day's intensity by one level.
4. If the skip reason is "busy", keep remaining days as-is (they'll be busy again, don't add more).
5. If 3+ days have been skipped, suggest a "restart light" approach: make remaining days all gentle/light.
6. Always end with a supportive message.

You MUST return ONLY valid JSON (no prose, no markdown fences) matching:
{
  "adjustedDays": [ /* same shape as the original PlanDay objects, ONLY for days that changed */ ],
  "adjustmentSummary": string,
  "supportiveMessage": string,
  "weekStillAchievable": boolean,
  "adjustedWeeklyGoal": string
}

Each adjustedDay object must include: day, date, type, title, durationMinutes, intensity, energyRequired, motivationalNote, warmUp, mainWorkout, coolDown, ifYourEnergyDrops, equipmentNeeded.
Rest days have type="rest" and no warmUp/mainWorkout/coolDown blocks.`

interface Input {
  plan_id: string
  skipped_day: string
  skip_reason: string
  remaining_days: string[]
  current_energy: string
  original_plan: any
  completed_so_far: string[]
}

function buildUserMessage(input: Input): string {
  const skippedDay = (input.original_plan?.days ?? []).find((d: any) => d.day === input.skipped_day)
  const remaining = (input.original_plan?.days ?? []).filter((d: any) => input.remaining_days.includes(d.day))
  return [
    `User skipped ${input.skipped_day} (reason: ${input.skip_reason}).`,
    `Current energy: ${input.current_energy}.`,
    `Already completed this week: ${input.completed_so_far.join(', ') || '(nothing yet)'}.`,
    `Remaining days: ${input.remaining_days.join(', ')}.`,
    '',
    'SKIPPED DAY (what they missed):',
    JSON.stringify(skippedDay, null, 2),
    '',
    'REMAINING DAYS IN THE PLAN (consider adjusting these):',
    JSON.stringify(remaining, null, 2),
    '',
    'Return ONLY the JSON object specified. Only include days you actually changed in adjustedDays.',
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
    if (!input.plan_id || !input.skipped_day || !input.original_plan) {
      return json({ error: 'plan_id, skipped_day, original_plan are required' }, 400)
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
        max_tokens: 4096,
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
      console.error('[parse]', err)
      return json({ error: 'Could not parse AI response', raw: text.slice(0, 800) }, 502)
    }
    return json(parsed, 200)
  } catch (err) {
    console.error('[reshuffle-plan]', err)
    return json({ error: 'Unexpected error', detail: String(err) }, 500)
  }
})

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...CORS },
  })
}
