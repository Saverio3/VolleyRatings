import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { AuthForm } from "@/components/auth/AuthForm";

export const metadata: Metadata = { title: "Create account — VolleyRatings", robots: { index: false } };

export default function SignupPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  return <AuthForm mode="signup" />;
}
