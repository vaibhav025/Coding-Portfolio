// The Worker behind the site. Cloudflare serves the pages by itself; only /api/* comes here.
import { contact } from "./contact";

export interface Env {
  ASSETS: { fetch(req: Request): Promise<Response> };
  CONTACT_LIMIT: { limit(o: { key: string }): Promise<{ success: boolean }> };
  /** Secrets. Set with: npx wrangler secret put NAME */
  RESEND_API_KEY?: string; CONTACT_FROM?: string;
}

const fail = (status: number, error: string) => Response.json({ ok: false, error }, { status });

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(req);
    if (req.method !== "POST") return fail(405, "method");
    if (req.headers.get("origin") !== url.origin) return fail(403, "origin"); // only this site's own pages may call it
    if (Number(req.headers.get("content-length") ?? 0) > 40_000) return fail(413, "too large");
    if (url.pathname === "/api/contact") return contact(req, env);
    return fail(404, "not found");
  },
};
