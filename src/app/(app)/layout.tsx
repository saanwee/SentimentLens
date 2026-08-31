import type { ReactNode } from "react";
import { verifySession } from "@/lib/dal";
import { listAnalysesForUser } from "@/lib/db/analyses";
import { AppShell } from "@/components/shared/AppShell";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const session = await verifySession();
  const records = await listAnalysesForUser(session.userId);
  const analyses = records.map((r) => ({ id: r.id, title: r.title, format: r.response.format, createdAt: r.createdAt }));

  return (
    <AppShell email={session.email} analyses={analyses}>
      {children}
    </AppShell>
  );
}
