import { NextResponse } from "next/server";
import { site } from "@/lib/config/site";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const { name, email, message } = await req.json().catch(() => ({}));
  if (!name || !email || !message) return NextResponse.json({ error: "missing" }, { status: 400 });

  const key = process.env.RESEND_API_KEY;
  if (key) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: `VolleyRatings <noreply@${new URL(site.url).hostname}>`,
          to: [site.contactInbox],
          reply_to: email,
          subject: `Contact form — ${name}`,
          text: `From: ${name} <${email}>\n\n${message}`,
        }),
      });
      if (!res.ok) throw new Error(await res.text());
    } catch (e) {
      console.error("contact email failed:", e);
      return NextResponse.json({ error: "send_failed" }, { status: 502 });
    }
  } else {
    console.log("[contact] (no RESEND_API_KEY) ", { name, email, message });
  }
  return NextResponse.json({ ok: true });
}
