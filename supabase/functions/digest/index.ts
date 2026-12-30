// Sends each person their own new roles on Telegram, with resume PDFs. Only the database can call it (x-hook key).
import { createClient } from "npm:@supabase/supabase-js@2.121.0";
import { jsPDF } from "npm:jspdf@3.0.1";
import { makePdf, full, fileName } from "./resume.mjs";
const env = Deno.env.toObject();
const secret = env.SUPABASE_SERVICE_ROLE_KEY || JSON.parse(env.SUPABASE_SECRET_KEYS || "{}").default;
const sb = createClient(env.SUPABASE_URL, secret, { auth: { persistSession: false } });
const SITE = env.SITE_URL || "https://vinayak-12-techie.github.io/job-desk/";
const nice = (d: string) => d ? new Date(d + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }) : "";
const day = () => new Date(Date.now() + 5.5 * 36e5).toISOString().slice(0, 10);
async function fonts() {
  const t = await (await fetch(SITE + "fonts.js", { signal: AbortSignal.timeout(15000) })).text();
  const LM: Record<string, string> = {};
  for (const m of t.matchAll(/\b([a-zA-Z]):"([A-Za-z0-9+/=]{1000,})"/g)) LM[m[1]] = m[2];
  if (Object.keys(LM).length < 8) throw new Error("fonts not available");
  return LM;
}
Deno.serve(async (req: Request) => {
  const { data: ok } = await sb.rpc("check_hook", { k: req.headers.get("x-hook") || "" });
  if (!ok) return new Response("no", { status: 401 });
  const token = env.TELEGRAM_BOT_TOKEN, today = day(), problems: string[] = [];
  if (!token) return Response.json({ sent: 0, problems: ["TELEGRAM_BOT_TOKEN is not set"] });
  const api = async (m: string, init: RequestInit) => { const r = await fetch(`https://api.telegram.org/bot${token}/${m}`, init); const d = await r.json().catch(() => ({})); if (!d.ok) throw new Error("Telegram: " + (d.description || r.status)) };
  const { data: people, error } = await sb.from("profiles").select("user_id,data,base,telegram_chat").not("telegram_chat", "is", null);
  if (error) return Response.json({ sent: 0, problems: [error.message] });
  let sent = 0, LM: Record<string, string> | null = null;
  for (const [n, u] of people.entries()) try {
    const { data: rows, error: e } = await sb.from("user_jobs").select("id,data").eq("user_id", u.user_id).is("sent_at", null).eq("data->>stage", "New").eq("data->>foundOn", today);
    if (e) throw e;
    const { data: due } = await sb.from("user_jobs").select("data").eq("user_id", u.user_id).eq("data->>stage", "Applied").gt("data->>followUp", "").lte("data->>followUp", today);
    if (!rows.length && !due?.length) continue;
    const rank: Record<string, number> = { strong: 0, good: 1, reach: 2 };
    rows.sort((a: any, b: any) => +!!b.data.kit - +!!a.data.kit || (rank[a.data.tier] ?? 1) - (rank[b.data.tier] ?? 1));
    const text = [`Job scan, ${nice(today)}: ${rows.length} new ${rows.length === 1 ? "role" : "roles"}`, "",
      ...rows.slice(0, 8).flatMap((r: any, i: number) => [`${i + 1}. ${r.data.company}: ${r.data.title}`, [String(r.data.city || "").split(",").slice(0, 2).join(","), r.data.exp, r.data.posted && "posted " + nice(r.data.posted)].filter(Boolean).join(", "), r.data.url || "", ""]),
      rows.length > 8 ? `${rows.length - 8} more on your dashboard.` : null,
      due?.length ? `Follow up today: ${due.map((d: any) => d.data.company).join(", ")}` : null, `Dashboard: ${SITE}`].filter((x) => x !== null).join("\n").slice(0, 4000);
    await api("sendMessage", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: u.telegram_chat, text, link_preview_options: { is_disabled: true } }) });
    sent++;
    if (rows.length) { const { error: x } = await sb.from("user_jobs").update({ sent_at: new Date().toISOString() }).in("id", rows.map((r: any) => r.id)); if (x) problems.push(x.message) }
    for (const r of rows.filter((r: any) => r.data.kit && u.base).slice(0, 5)) try {
      LM ??= await fonts();
      const f = new FormData();
      f.set("chat_id", u.telegram_chat); f.set("caption", `${r.data.company}: ${r.data.title}\n${SITE}#${r.id}`);
      f.set("document", new Blob([makePdf({ jsPDF, LM, me: u.data, resume: full(r.data.kit, u.base) })], { type: "application/pdf" }), fileName(u.data, r.data.company));
      await api("sendDocument", { method: "POST", body: f });
    } catch (x) { problems.push(`Person ${n + 1}, PDF: ${(x as Error).message}`) }
  } catch (x) { problems.push(`Person ${n + 1}: ${(x as Error).message}`) }
  await sb.from("runs").insert({ info: { messages: sent, problems } });
  return Response.json({ sent, problems });
});
