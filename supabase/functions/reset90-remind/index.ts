// Reset 90 reminders: called by pg_cron at 8:30 AM, 6 PM and 10:30 PM IST. Sends a web push to Hari's phone.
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
  let slot = "night";
  try { slot = (await req.json()).slot ?? slot; } catch (_) { /* default */ }

  const push = await doc("reset_logs", "push");
  const subs: any[] = push?.subs ?? [];
  if (!subs.length) return Response.json({ sent: 0, reason: "no subscriptions" });

  const t = istToday(), dow = istDow();
  const day = (await doc("reset_logs", "d-" + t)) ?? { t: {} };
  const rb = await doc("logs", "d-" + t);
  const tk = day.t ?? {};
  const gym = !!tk.gym || !!(rb && (rb.done || Object.keys(rb.sets ?? {}).length));
  const soc = !!tk.soc, am = !!tk.am, pm = !!tk.pm, chk = !!tk.chk;

  let title = "Reset 90", body = "";
  if (slot === "morning") {
    title = am ? "Good start" : "Morning: skin first";
    body = (am ? "Skin done. " : "Face wash → moisturiser → sunscreen. ") + "Set today’s day type and plan your social rep.";
  } else if (slot === "evening") {
    const open = [!gym && (dow === 0 ? null : "gym"), !soc && "social rep"].filter(Boolean);
    title = open.length ? `Still open: ${open.join(" + ")}` : "Big ones done";
    body = open.length ? "There’s still time today. The attempt counts, not the result." : "Gym and social rep are in. Easy evening.";
  } else {
    const open = [!pm && "night skin", !chk && "check-in"].filter(Boolean);
    title = open.length ? `Close the day: ${open.join(" + ")}` : "Day closed";
    body = open.length ? "Two minutes, then phone down." : "Everything’s logged. Sleep well.";
    if (dow === 4) {
      const mon = new Date(Date.parse(t) - 3 * 864e5).toISOString().slice(0, 10);
      const wk = await doc("reset_logs", "w-" + mon);
      if (!wk?.wk?.plan) body += " No weekend plan yet: pick one tonight or the app picks one tomorrow.";
    }
  }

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
