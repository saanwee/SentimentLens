"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { verifySession } from "@/lib/dal";
import { createAnalysis, deleteAnalysisForUser } from "@/lib/db/analyses";
import { analyzeConversation } from "@/lib/analyzeConversation";

export interface StartAnalysisInput {
  title: string;
  text: string;
}

export async function startAnalysis(input: StartAnalysisInput): Promise<never> {
  const session = await verifySession();
  const response = await analyzeConversation({ text: input.text, fileName: input.title });
  const analysis = await createAnalysis(session.userId, { title: input.title, response });

  // The sidebar lives in the (app) layout shared by /upload and
  // /dashboard/*; without this it stays on the stale, pre-creation list.
  revalidatePath("/upload", "layout");
  redirect(`/dashboard/${analysis.id}`);
}

export async function deleteAnalysis(id: string): Promise<{ deleted: boolean }> {
  const session = await verifySession();
  const deleted = await deleteAnalysisForUser(id, session.userId);
  revalidatePath("/upload", "layout");
  return { deleted };
}
