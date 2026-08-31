import "server-only";
import { sql } from "./client";
import type { AnalysisResponse } from "@/types/analysis";

export interface AnalysisRecord {
  id: string;
  title: string;
  response: AnalysisResponse;
  createdAt: string;
}

interface AnalysisRow {
  id: string;
  title: string;
  response: AnalysisResponse;
  created_at: string;
}

function toRecord(row: AnalysisRow): AnalysisRecord {
  return { id: row.id, title: row.title, response: row.response, createdAt: row.created_at };
}

export async function createAnalysis(
  userId: string,
  input: { title: string; response: AnalysisResponse }
): Promise<AnalysisRecord> {
  const rows = await sql<AnalysisRow[]>`
    insert into analyses (user_id, title, response)
    values (${userId}, ${input.title}, ${sql.json(input.response)})
    returning id, title, response, created_at
  `;
  return toRecord(rows[0]);
}

export async function listAnalysesForUser(userId: string): Promise<AnalysisRecord[]> {
  const rows = await sql<AnalysisRow[]>`
    select id, title, response, created_at
    from analyses
    where user_id = ${userId}
    order by created_at desc
  `;
  return rows.map(toRecord);
}

export async function getAnalysisForUser(id: string, userId: string): Promise<AnalysisRecord | null> {
  const rows = await sql<AnalysisRow[]>`
    select id, title, response, created_at
    from analyses
    where id = ${id} and user_id = ${userId}
    limit 1
  `;
  return rows[0] ? toRecord(rows[0]) : null;
}

/** Returns true if a row was actually deleted (i.e. it existed and belonged
 * to this user), so the caller can tell a no-op from a real deletion. */
export async function deleteAnalysisForUser(id: string, userId: string): Promise<boolean> {
  const rows = await sql<{ id: string }[]>`
    delete from analyses
    where id = ${id} and user_id = ${userId}
    returning id
  `;
  return rows.length > 0;
}
