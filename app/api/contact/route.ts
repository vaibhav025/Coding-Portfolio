import { site } from "@/content/site";

const hits = new Map<string, number[]>();
const bad = (status: number, error: string) => Response.json({ ok: false, error }, { status });

export async function POST(req: Request) {
  let data: Record<string, unknown>;
  try { data = await req.json(); } catch { return bad(400, "invalid"); }
  const text = (k: string, max: number) => String(data[k] ?? "").trim().slice(0, max);
  const name = text("name", 120), email = text("email", 200), message = text("message", 5000);
  if (text("website", 200)) return bad(400, "invalid"); // honeypot: people never see this field
  if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return bad(400, "invalid");

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local", now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000);
  if (recent.length >= 5) return bad(429, "busy");
  if (hits.size > 5000) hits.clear();
  hits.set(ip, [...recent, now]);

  const key = process.env.RESEND_API_KEY;
  if (!key) return bad(503, "unconfigured");
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM || "Portfolio <onboarding@resend.dev>",
        to: [site.email], reply_to: email, subject: `Portfolio message from ${name.replace(/[\r\n]+/g, " ")}`,
        text: `${message}\n\n${name}\n${email}`,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    return r.ok ? Response.json({ ok: true }) : bad(502, "failed");
  } catch { return bad(502, "failed"); }
}
