import { relations } from "drizzle-orm";
import { integer, pgTable, text, timestamp, unique } from "drizzle-orm/pg-core";
import { user } from "./user";

export const universitas = pgTable(
  "universitas",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    namaUniv: text("nama_univ").notNull(),
    rankUniv: integer("rank_univ").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [unique("universitas_nama_univ_unique").on(t.namaUniv), unique("universitas_rank_univ_unique").on(t.rankUniv)],
);

export const programStudi = pgTable("program_studi", {
  id: integer().primaryKey().generatedAlwaysAsIdentity(),
  nama: text().notNull(),
  passedGrade: integer("passed_grade").notNull(),
  dayaTampung: integer("daya_tampung"),
  peminat: integer(),
  /** Asal dan tahun data, supaya angka yang dilihat siswa bisa dipertanggungjawabkan. */
  sumber: text(),
  tahun: integer(),
  univId: integer("univ_id")
    .notNull()
    .references(() => universitas.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const universitasRelations = relations(universitas, ({ many }) => ({
  programStudi: many(programStudi),
}));

export const programStudiRelations = relations(programStudi, ({ one }) => ({
  universitas: one(universitas, {
    fields: [programStudi.univId],
    references: [universitas.id],
  }),
}));

/** Target prodi pilihan siswa, untuk membandingkan skor try out dengan passing grade-nya. */
export const studentTargetProdi = pgTable("student_target_prodi", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  programStudiId: integer("program_studi_id")
    .notNull()
    .references(() => programStudi.id, { onDelete: "cascade" }),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
