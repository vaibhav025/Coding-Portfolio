import { site } from "../content/site";
import type { Env } from "./index";

/** The contact form. It never reports success unless the mail service accepted the message. */
const bad = (status: number, error: string) => Response.json({ ok: false, error }, { status });

export async function contact(req: Request, env: Env) {
  let data: Record<string, unknown>;
  try { data = await req.json(); } catch { return bad(400, "invalid"); }
  const text = (k: string, max: number) => String(data[k] ?? "").trim().slice(0, max);
  const name = text("name", 120), email = text("email", 200), message = text("message", 5000);
  if (text("website", 200)) return bad(400, "invalid"); // honeypot: people never see this field
  if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad(400, "invalid");

  const { success } = await env.CONTACT_LIMIT.limit({ key: req.headers.get("cf-connecting-ip") ?? "local" });
  if (!success) return bad(429, "busy");

  const key = env.RESEND_API_KEY;
  if (!key) return bad(503, "unconfigured");
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: env.CONTACT_FROM || "Portfolio <onboarding@resend.dev>",
        to: [site.email], reply_to: email, subject: `Portfolio message from ${name.replace(/[\r\n]+/g, " ")}`,
        text: `${message}\n\n${name}\n${email}`,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    return r.ok ? Response.json({ ok: true }) : bad(502, "failed");
  } catch { return bad(502, "failed"); }
}
