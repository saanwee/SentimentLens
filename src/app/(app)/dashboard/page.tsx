import { redirect } from "next/navigation";
import { verifySession } from "@/lib/dal";
import { listAnalysesForUser } from "@/lib/db/analyses";

export default async function DashboardIndexPage() {
  const session = await verifySession();
  const analyses = await listAnalysesForUser(session.userId);

  if (analyses.length === 0) {
    redirect("/upload");
  }
  redirect(`/dashboard/${analyses[0].id}`);
}
