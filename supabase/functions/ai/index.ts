// Links a signed-in person's Telegram chat. The user is checked here, so verify_jwt is off.
import { createClient } from "npm:@supabase/supabase-js@2.121.0";
const env = Deno.env.toObject();
const secret = env.SUPABASE_SERVICE_ROLE_KEY || JSON.parse(env.SUPABASE_SECRET_KEYS || "{}").default;
const sb = createClient(env.SUPABASE_URL, secret, { auth: { persistSession: false } });
const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, apikey, content-type, x-client-info" };
const out = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "content-type": "application/json" } });
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const token = (req.headers.get("authorization") || "").replace(/^Bearer /i, "");
  const { data: who } = token ? await sb.auth.getUser(token) : { data: null };
  const uid = who?.user?.id;
  if (!uid) return out(401, { error: "Sign in again." });
  let q: any; try { q = await req.json() } catch { return out(400, { error: "Bad request." }) }
  if (q.action !== "telegram") return out(503, { error: "AI is not set up on this site." });
  const { data: p } = await sb.from("profiles").select("telegram_code").eq("user_id", uid).single();
  if (!env.TELEGRAM_BOT_TOKEN || !p) return out(503, { error: "Telegram is not set up on this site yet." });
  const api = `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/`;
  try {
    const u = await (await fetch(api + "getUpdates?offset=-100")).json();
    const hit = (u.result || []).findLast((x: any) => x.message?.chat?.type === "private" && x.message.text === "/start " + p.telegram_code);
    if (!hit) return out(404, { error: "No message from you yet. Open the bot, press Start, then check again." });
    const { error } = await sb.from("profiles").update({ telegram_chat: String(hit.message.chat.id) }).eq("user_id", uid);
    if (error) throw error;
    await fetch(api + "sendMessage", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: hit.message.chat.id, text: "Connected. Your new roles will arrive here every morning." }) });
    return out(200, { ok: true });
  } catch { return out(502, { error: "Telegram could not be reached. Try again." }) }
});
