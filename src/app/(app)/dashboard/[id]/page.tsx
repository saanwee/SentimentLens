import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { verifySession } from "@/lib/dal";
import { getAnalysisForUser } from "@/lib/db/analyses";
import { DashboardScreen } from "@/components/dashboard/DashboardScreen";

export const metadata: Metadata = {
  title: "Dashboard — SentimentLens",
};

export default async function DashboardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await verifySession();
  const analysis = await getAnalysisForUser(id, session.userId);

  if (!analysis) {
    notFound();
  }

  return <DashboardScreen analysis={analysis} />;
}
