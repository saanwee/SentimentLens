import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { readSession } from "@/lib/session";
import { login } from "@/lib/actions/auth";
import { AuthShell } from "@/components/auth/AuthShell";
import { CredentialsForm } from "@/components/auth/CredentialsForm";

export const metadata: Metadata = {
  title: "Sign in — SentimentLens",
};

export default async function LoginPage() {
  const session = await readSession();
  if (session?.userId) redirect("/upload");

  return (
    <AuthShell
      heading="Sign in"
      subheading="Analyst access."
      footer={
        <>
          Don&apos;t have an account? <Link href="/signup">Create one</Link>.
        </>
      }
    >
      <CredentialsForm action={login} submitLabel="Sign in" passwordAutoComplete="current-password" />
    </AuthShell>
  );
}
