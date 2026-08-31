import "server-only";
import { sql } from "./client";

export interface UserRecord {
  id: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export async function findUserByEmail(email: string): Promise<UserRecord | null> {
  const rows = await sql<{ id: string; email: string; password_hash: string; created_at: string }[]>`
    select id, email, password_hash, created_at
    from users
    where email = ${email}
    limit 1
  `;
  const row = rows[0];
  if (!row) return null;
  return { id: row.id, email: row.email, passwordHash: row.password_hash, createdAt: row.created_at };
}

export async function createUser(email: string, passwordHash: string): Promise<UserRecord> {
  const rows = await sql<{ id: string; email: string; password_hash: string; created_at: string }[]>`
    insert into users (email, password_hash)
    values (${email}, ${passwordHash})
    returning id, email, password_hash, created_at
  `;
  const row = rows[0];
  return { id: row.id, email: row.email, passwordHash: row.password_hash, createdAt: row.created_at };
}
