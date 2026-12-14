import { db } from "@habitutor/db";
import { sql } from "drizzle-orm";

const DEFAULT_TIMEOUT_MS = 3000;

async function pingDatabase() {
  await db.execute(sql`select 1`);
}

export async function checkHealth(ping: () => Promise<void> = pingDatabase, timeoutMs = DEFAULT_TIMEOUT_MS) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("timeout")), timeoutMs);
  });

  try {
    await Promise.race([ping(), timeout]);
    return { ok: true };
  } catch {
    return { ok: false };
  } finally {
    clearTimeout(timer);
  }
}
