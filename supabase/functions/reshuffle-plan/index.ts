// Stub: implemented in next session.
// Will accept a plan_id + skipped_day and return adjusted days for the rest of the week.

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

Deno.serve((req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS })
  return new Response(
    JSON.stringify({ error: 'Not implemented yet' }),
    { status: 501, headers: { 'content-type': 'application/json', ...CORS } },
  )
})
