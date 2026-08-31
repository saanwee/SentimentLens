import { NextResponse } from "next/server";
import { z } from "zod";
import { readSession } from "@/lib/session";
import { analyzeConversation } from "@/lib/analyzeConversation";

const RequestBodySchema = z.object({
  text: z.string().min(1),
  fileName: z.string().min(1),
});

export async function POST(request: Request) {
  // Gate the route itself, not just the pages that call it — otherwise
  // anyone can POST here directly and spend the OpenAI budget.
  const session = await readSession();
  if (!session?.userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const bodyResult = RequestBodySchema.safeParse(await request.json().catch(() => null));
  if (!bodyResult.success) {
    return NextResponse.json({ error: "Expected { text, fileName }" }, { status: 400 });
  }

  try {
    const response = await analyzeConversation(bodyResult.data);
    return NextResponse.json(response);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Analysis failed";
    const status = message.includes("isn't wired up") ? 501 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
