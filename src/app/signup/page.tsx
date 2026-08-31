import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { readSession } from "@/lib/session";
import { signup } from "@/lib/actions/auth";
import { AuthShell } from "@/components/auth/AuthShell";
import { CredentialsForm } from "@/components/auth/CredentialsForm";

export const metadata: Metadata = {
  title: "Create account — SentimentLens",
};

export default async function SignupPage() {
  const session = await readSession();
  if (session?.userId) redirect("/upload");

  return (
    <AuthShell
      heading="Create account"
      subheading="No email verification needed — pick a password and you're in."
      footer={
        <>
          Already have an account? <Link href="/login">Sign in</Link>.
        </>
      }
    >
      <CredentialsForm action={signup} submitLabel="Create account" passwordAutoComplete="new-password" />
    </AuthShell>
  );
}
