// Rebuild reminder: called by pg_cron at 6 PM IST. Sends a web push to Hari's phone.
// Deployed with verify_jwt = false; it checks the x-cron-key header against public.app_secrets instead.
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const USER = "7e0db1ec-dca7-4906-b869-dd2f128d72b1";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

const istToday = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
const istDow = () => new Date(Date.now() + 5.5 * 3600e3).getUTCDay(); // 0 Sun .. 6 Sat

async function doc(table: string, id: string) {
  const { data } = await sb.from(table).select("data").eq("user_id", USER).eq("id", id).maybeSingle();
  return (data?.data ?? null) as any;
}

Deno.serve(async (req) => {
  const { data: secrets } = await sb.from("app_secrets").select("name,value");
  const S = Object.fromEntries((secrets ?? []).map((r: any) => [r.name, r.value]));
  if (!S.cron_key || req.headers.get("x-cron-key") !== S.cron_key) return new Response("forbidden", { status: 403 });
  const push = await doc("reset_logs", "push");
  const subs: any[] = push?.subs ?? [];
  if (!subs.length) return Response.json({ sent: 0, reason: "no subscriptions" });

  const t = istToday(), dow = istDow();
  const { data: rows } = await sb.from("reset_logs").select("id,data").eq("user_id", USER).or("id.like.d-%,id.like.w-%,id.eq.settings");
  const docs = Object.fromEntries((rows ?? []).map((r: any) => [r.id, r.data ?? {}])) as Record<string, any>;
  const start = docs.settings?.start ?? t;

  // Same rule as the app: a day counts only if something real was done on it.
  const active = new Set<string>();
  for (const [id, d] of Object.entries(docs)) {
    if (id.startsWith("d-")) { if (["gym", "soc", "skin", "fit"].some((k) => d.t?.[k]) || d.sq?.done || d.x?.length) active.add(id.slice(2)); }
    else if (id.startsWith("w-")) for (const list of Object.values(d.log ?? {}) as any[]) for (const x of list ?? []) if (x.d) active.add(x.d);
  }
  const past = [...active].filter((s) => s >= start && s <= t).sort();
  const last = past.at(-1) ?? start;
  const quiet = Math.round((Date.parse(t) - Date.parse(last)) / 864e5);
  if (quiet > 3 && quiet % 3 !== 0) return Response.json({ sent: 0, reason: "quiet spell, next nudge every 3 days", quiet });

  const tk = docs["d-" + t]?.t ?? {};
  const open = [!tk.gym && dow !== 0 && "gym", !tk.soc && "one social rep"].filter(Boolean);
  if (!open.length) return Response.json({ sent: 0, reason: "main things done" });
  const n = past.length, today = active.has(t);
  const title = today ? `Still open: ${open.join(" + ")}` : quiet >= 3 ? "Welcome back, whenever you\u2019re ready" : n ? `Day ${n + 1} is one action away` : "One action starts Day 1";
  const body = today ? "Today already counts. This is extra." : quiet >= 3 && n ? `You\u2019re still on Day ${n + 1}. Open the app for one small thing.` : "Gym, a call, a hi. Any one thing counts.";
  const slot = "evening";

  webpush.setVapidDetails("mailto:justhariharan@gmail.com", S.vapid_public, S.vapid_private);
  const payload = JSON.stringify({ title, body, tag: "reset90-" + slot, url: "/" });
  let sent = 0; const dead: string[] = [];
  for (const s of subs) {
    try { await webpush.sendNotification(s, payload, { TTL: 3 * 3600 }); sent++; }
    catch (e: any) { if (e?.statusCode === 404 || e?.statusCode === 410) dead.push(s.endpoint); else console.error("push failed", e?.statusCode, e?.body); }
  }
  if (dead.length) {
    const keep = subs.filter((s) => !dead.includes(s.endpoint));
    await sb.from("reset_logs").update({ data: { ...push, subs: keep, _t: Date.now() }, updated_at: new Date().toISOString() }).eq("user_id", USER).eq("id", "push");
  }
  return Response.json({ sent, removed: dead.length, title, body });
});
