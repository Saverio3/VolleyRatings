import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = { title: "Sign in — VolleyRatings", robots: { index: false } };

export default function LoginPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  return <AuthForm mode="signin" />;
}
