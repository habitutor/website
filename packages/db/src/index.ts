import { config } from "dotenv";
import type { ExtractTablesWithRelations } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import type { PgTransaction } from "drizzle-orm/pg-core";
import type { NodePgQueryResultHKT } from "drizzle-orm/node-postgres/session";
import { Pool } from "pg";
import * as auth from "./schema/auth";
import * as community from "./schema/community";
import * as contentPracticeAnswer from "./schema/content-practice-answer";
import * as dashboard from "./schema/dashboard";
import * as flashcard from "./schema/flashcard";
import * as habitMissionDay from "./schema/habit-mission-day";
import * as notification from "./schema/notification";
import * as practice from "./schema/practice-pack";
import * as question from "./schema/question";
import * as questionReport from "./schema/question-report";
import * as recording from "./schema/recording";
import * as affiliate from "./schema/affiliate";
import * as referral from "./schema/referral";
import * as transaction from "./schema/transaction";
import * as tryout from "./schema/tryout";
import * as universitas from "./schema/universitas";
import * as freemium from "./schema/freemium";
import * as ptnTour from "./schema/ptn-tour";

const schema = {
  ...auth,
  ...community,
  ...contentPracticeAnswer,
  ...notification,
  ...practice,
  ...question,
  ...questionReport,
  ...recording,
  ...flashcard,
  ...freemium,
  ...habitMissionDay,
  ...dashboard,
  ...affiliate,
  ...referral,
  ...transaction,
  ...tryout,
  ...universitas,
  ...ptnTour,
};

function loadDatabaseUrl() {
  if (!process.env.DATABASE_URL) {
    config({ quiet: true });
    config({ path: "apps/server/.env", quiet: true });
    config({ path: "apps/server/.env.local", quiet: true });
  }
}

function createDb() {
  loadDatabaseUrl();
  const pool = new Pool({ connectionString: process.env.DATABASE_URL || "" });

  return drizzle({
    client: pool,
    casing: "snake_case",
    schema,
  });
}

type DbClient = ReturnType<typeof createDb>;

export const db = createDb();

export type Schema = typeof schema;
export type DrizzleDatabase =
  | DbClient
  | PgTransaction<NodePgQueryResultHKT, Schema, ExtractTablesWithRelations<Schema>>;
