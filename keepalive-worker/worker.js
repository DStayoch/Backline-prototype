// Keeps the free-plan Supabase project awake. Supabase pauses a project after
// about a week without activity, which takes the live app offline.
//
// Runs on a Cloudflare cron trigger (twice a day) rather than only in GitHub
// Actions, because GitHub disables scheduled workflows after 60 days with no
// commits to the repository — that is what let the project pause in Dec 2026.
//
// The query is a public portal lookup with a token that never exists: it runs
// a real query, reads no customer data, and returns an empty list.
// Remove this Worker after upgrading Supabase to the Pro plan.

async function ping(env) {
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/get_customer_portal_by_token`, {
    method: "POST",
    headers: {
      apikey: env.SUPABASE_ANON_KEY,
      Authorization: `Bearer ${env.SUPABASE_ANON_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ input_token: "backline-keepalive-ping-000000000000" }),
  });
  return res.status;
}

export default {
  async scheduled(event, env, ctx) {
    const status = await ping(env);
    console.log(`Supabase responded: HTTP ${status}`);
    if (status !== 200) throw new Error(`Supabase did not respond normally (HTTP ${status}). The project may be paused.`);
  },
  // Manual check: open the Worker's URL to run one ping now.
  async fetch(request, env) {
    const status = await ping(env).catch(() => "unreachable");
    return new Response(`Supabase responded: HTTP ${status}\n`, { status: status === 200 ? 200 : 502 });
  },
};
