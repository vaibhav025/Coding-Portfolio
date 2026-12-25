"use client";
import { useRef, useState } from "react";
import { site } from "@/content/site";
import { Arrow } from "./Icon";

type State = "idle" | "sending" | "sent" | "failed";
export default function ContactForm() {
  const [state, setState] = useState<State>("idle"), [errs, setErrs] = useState<Record<string, string>>({}), [mail, setMail] = useState(`mailto:${site.email}`);
  const form = useRef<HTMLFormElement>(null);
  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (state === "sending") return;
    const d = Object.fromEntries(new FormData(form.current!)) as Record<string, string>, er: Record<string, string> = {};
    if (!d.name.trim()) er.name = "Add your name";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) er.email = "Add a valid email";
    if (!d.message.trim()) er.message = "Add a short message";
    setErrs(er);
    const first = Object.keys(er)[0];
    if (first) { (form.current!.elements.namedItem(first) as HTMLElement).focus(); return; }
    setMail(`mailto:${site.email}?subject=${encodeURIComponent(`Portfolio message from ${d.name}`)}&body=${encodeURIComponent(d.message)}`);
    setState("sending");
    try {
      const r = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) });
      const ok = r.ok && (await r.json()).ok === true;
      setState(ok ? "sent" : "failed");
      if (ok) form.current?.reset();
    } catch { setState("failed"); }
  }
  const field = (k: string) => ({ id: k, name: k, "aria-invalid": !!errs[k], "aria-describedby": errs[k] ? `${k}-e` : undefined });
  const err = (k: string) => errs[k] && <em id={`${k}-e`}>{errs[k]}</em>;
  return (
    <form ref={form} onSubmit={send} noValidate className="form">
      <div className="f"><label htmlFor="name">Name</label><input {...field("name")} autoComplete="name" placeholder="Your name" maxLength={120} />{err("name")}</div>
      <div className="f"><label htmlFor="email">Email</label><input {...field("email")} type="email" autoComplete="email" placeholder="you@company.com" maxLength={200} />{err("email")}</div>
      <div className="f wide"><label htmlFor="message">Message</label><textarea {...field("message")} rows={2} placeholder="Tell me about the role or project" maxLength={5000} />{err("message")}</div>
      <input className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <button className="pill send" disabled={state === "sending"}><span>{state === "sending" ? "Sending" : "Send message"}</span><Arrow /></button>
      <p className="status" role="status">
        {state === "sent" && "Message sent. Thank you, I’ll reply by email."}
        {state === "failed" && <>That did not send. <a href={mail}>Email me instead</a>, your message is already filled in.</>}
      </p>
    </form>
  );
}
