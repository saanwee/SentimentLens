import "server-only";
import postgres from "postgres";

declare global {
  var __sentimentlensSql: ReturnType<typeof postgres> | undefined;
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is not set.");
}

// Reused across hot reloads / serverless invocations instead of opening a
// fresh connection pool per request.
export const sql = global.__sentimentlensSql ?? postgres(connectionString);

if (process.env.NODE_ENV !== "production") {
  global.__sentimentlensSql = sql;
}
