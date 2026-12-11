import type { DrizzleDatabase } from "@habitutor/db";
import { sql } from "drizzle-orm";
import type { AnswerRow } from "./logic";

function rowsOf<T>(result: unknown) {
  return ((Array.isArray(result) ? result : (result as { rows?: unknown[] }).rows) ?? []) as T[];
}

type RawAnswer = Omit<AnswerRow, "answeredAt" | "chosenId"> & { answeredAt: string | Date; chosenId: string | number };

/**
 * Semua jawaban pilihan ganda siswa dari keempat sumber, benar maupun salah.
 * Untuk soal try out pilihan ganda kompleks, chosenId berisi beberapa id dipisah koma.
 */
export async function answerRows(db: DrizzleDatabase, userId: string): Promise<AnswerRow[]> {
  const result = await db.execute(sql`
    select 't:' || ts.id as "key", 'tryout' as "source", t.judul as "sourceName", sub.nama_subtes as "subtest",
      j.is_benar as "correct", coalesce(j.dijawab_at, s.selesai_at, s.updated_at) as "answeredAt",
      coalesce(j.pilihan_id::text, array_to_string(j.pilihan_ids, ',')) as "chosenId"
    from tryout_sesi s
    join tryout t on t.id = s.tryout_id
    join tryout_jawaban j on j.sesi_id = s.id
    join tryout_sesi_soal ss on ss.id = j.sesi_soal_id
    join tryout_soal ts on ts.id = ss.soal_id
    join tryout_subtes sub on sub.id = ts.subtes_id
    where s.user_id = ${userId} and s.status = 'selesai'
      and (j.pilihan_id is not null or cardinality(j.pilihan_ids) > 0) and j.is_benar is not null
    union all
    select 'q:' || a.question_id, 'kelas', 'Latihan kelas: ' || c.title, st.name,
      a.is_correct, a.answered_at, a.selected_answer_id::text
    from content_practice_answer a
    join content_item c on c.id = a.content_item_id
    join subtest st on st.id = c.subtest_id
    where a.user_id = ${userId} and a.archived_at is null
    union all
    select 'q:' || fa.question_id, 'brainGym', 'Brain Gym', null,
      o.is_correct, coalesce(fa.answered_at, fat.submitted_at), fa.selected_answer_id::text
    from user_flashcard_question_answer fa
    join user_flashcard_attempt fat on fat.id = fa.attempt_id
    join question_answer_option o on o.id = fa.selected_answer_id
    where fat.user_id = ${userId} and fat.submitted_at is not null
    union all
    select 'q:' || pa.question_id, 'paket', p.title, null,
      o.is_correct, coalesce(pat.completed_at, pat.started_at), pa.selected_answer_id::text
    from practice_pack_user_answer pa
    join practice_pack_attempt pat on pat.id = pa.attempt_id
    join practice_pack p on p.id = pat.practice_pack_id
    join question_answer_option o on o.id = pa.selected_answer_id
    where pat.user_id = ${userId} and pat.practice_pack_status = 'finished'
  `);
  return rowsOf<RawAnswer>(result).map((row) => ({
    ...row,
    correct: Boolean(row.correct),
    answeredAt: new Date(row.answeredAt),
    chosenId: String(row.chosenId),
  }));
}

export type BankQuestion = {
  id: number;
  content: string;
  contentJson: unknown;
  discussion: string;
  discussionJson: unknown;
};
export type BankOption = { id: number; questionId: number; code: string; content: string; isCorrect: boolean };
export type TryoutQuestion = {
  id: string;
  pertanyaan: string;
  gambarUrl: string | null;
  pembahasan: string | null;
  pembahasanGambar: string | null;
  tipe: "pilgan" | "multiple";
};
export type TryoutOption = {
  id: string;
  soalId: string;
  label: string;
  isi: string;
  gambarUrl: string | null;
  isBenar: boolean;
};

const idList = (ids: (string | number)[]) =>
  sql.join(
    ids.map((id) => sql`${id}`),
    sql`, `,
  );

export async function bankDetails(db: DrizzleDatabase, ids: number[]) {
  if (!ids.length) return { questions: [], options: [] };
  const questions = rowsOf<BankQuestion>(
    await db.execute(sql`select id, content, content_json as "contentJson", discussion, discussion_json as "discussionJson"
      from question where id in (${idList(ids)})`),
  );
  const options = rowsOf<BankOption>(
    await db.execute(sql`select id, question_id as "questionId", code, content, is_correct as "isCorrect"
      from question_answer_option where question_id in (${idList(ids)}) order by code`),
  );
  return { questions, options };
}

export async function tryoutDetails(db: DrizzleDatabase, ids: string[]) {
  if (!ids.length) return { questions: [], options: [] };
  const questions = rowsOf<TryoutQuestion>(
    await db.execute(sql`select id::text, pertanyaan, gambar_url as "gambarUrl", pembahasan, pembahasan_gambar as "pembahasanGambar", tipe
      from tryout_soal where id::text in (${idList(ids)})`),
  );
  const options = rowsOf<TryoutOption>(
    await db.execute(sql`select id::text, soal_id::text as "soalId", label, isi, gambar_url as "gambarUrl", is_benar as "isBenar"
      from tryout_pilihan_jawaban where soal_id::text in (${idList(ids)}) order by label`),
  );
  return { questions, options };
}
