"use client";
import { useState } from "react";
import { Loader2, Check } from "lucide-react";

export function ContactForm() {
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr(null); setBusy(true);
    const fd = new FormData(e.currentTarget);
    try {
      const r = await fetch("/api/contact", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: fd.get("name"), email: fd.get("email"), message: fd.get("message") }),
      });
      if (!r.ok) throw new Error();
      setDone(true);
    } catch { setErr("Couldn't send — please email us directly."); }
    finally { setBusy(false); }
  }

  if (done) return <div className="card rounded-2xl p-8 text-center"><Check className="mx-auto h-8 w-8 text-volt" /><p className="mt-3 font-medium">Thanks — we'll be in touch.</p></div>;

  const input = "h-11 w-full rounded-lg border border-line bg-surface px-3 text-sm focus:border-volt";
  return (
    <form onSubmit={submit} className="card space-y-3 rounded-2xl p-6">
      <input name="name" required placeholder="Your name" className={input} />
      <input name="email" type="email" required placeholder="Email" className={input} />
      <textarea name="message" required rows={5} placeholder="How can we help?" className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm focus:border-volt" />
      {err && <p className="text-sm text-danger">{err}</p>}
      <button disabled={busy} className="btn btn-primary h-11 w-full text-sm">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : "Send message"}</button>
    </form>
  );
}
