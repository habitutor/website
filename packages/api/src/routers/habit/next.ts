import type { DrizzleDatabase } from "@habitutor/db";
import { sql } from "drizzle-orm";

export type HabitTarget = {
  contentId: number;
  title: string;
  shortName: string;
  /** True kalau semua yang bisa diakses sudah selesai, jadi yang ini untuk diulang. */
  review: boolean;
  /** Nama subtes kalau target ini dipilih karena termasuk subtes terlemah di try out terakhir. */
  focus: string | null;
};

type Row = {
  contentId: number;
  title: string;
  shortName: string;
  hasVideo?: boolean;
  review: boolean;
  focus?: string | null;
};

function firstRow(result: unknown) {
  const rows = Array.isArray(result) ? result : (result as { rows?: unknown[] }).rows;
  return (rows?.[0] ?? null) as Row | null;
}

/** Yang ditawarkan untuk diulang dipilih karena paling lama tidak disentuh, bukan karena subtesnya lemah. */
const focusOf = (row: Row) => (row.review ? null : (row.focus ?? null));

/** Materi program habit (Reading Habits, Mabok Vocab, Anti Burnout), dihitung sebagai misi tersendiri. */
const isProgram = sql`(
	s.short_name = 'HAB'
	or (s.short_name = 'LBI' and c.title ilike 'reading habit%')
	or (s.short_name = 'LBing' and c.title ilike 'mabok vocab%')
)`;

const lastSubtest = (userId: string) => sql`(
	select c2.subtest_id from recent_content_view r
	join content_item c2 on c2.id = r.content_item_id
	where r.user_id = ${userId}
	order by r.viewed_at desc limit 1
)`;

/** Siswa gratis hanya bisa membuka materi pertama tiap kategori, sama dengan canAccessContent. */
const accessible = (hasFullAccess: boolean) => (hasFullAccess ? sql`true` : sql`c."order" = 1`);

/** Urutan kelas di daftar subtes terlemah (0 = paling lemah), atau null kalau bukan subtes lemah. */
function weakRank(weakSubtests: readonly string[]) {
  if (weakSubtests.length === 0) return sql`null::int`;
  const cases = weakSubtests.map((code, rank) => sql`when ${code.toLowerCase()} then ${sql.raw(String(rank))}`);
  return sql`case lower(s.short_name) ${sql.join(cases, sql` `)} end`;
}

/**
 * Materi berikutnya yang belum dipelajari, mulai dari subtes terlemah di try out terakhir,
 * lalu subtes yang terakhir dibuka.
 * Kalau sudah habis, yang paling lama tidak disentuh ditawarkan untuk diulang.
 */
export async function findNextMaterial(
  db: DrizzleDatabase,
  userId: string,
  hasFullAccess: boolean,
  weakSubtests: readonly string[] = [],
) {
  const rank = weakRank(weakSubtests);
  const row = firstRow(
    await db.execute(sql`
			select c.id as "contentId", c.title, s.short_name as "shortName",
				vm.id is not null as "hasVideo",
				coalesce(p.video_completed or p.note_completed, false) as "review",
				case when ${rank} is not null then s.name end as "focus"
			from content_item c
			join subtest s on s.id = c.subtest_id
			left join video_material vm on vm.content_item_id = c.id
			left join note_material nm on nm.content_item_id = c.id
			left join user_progress p on p.content_item_id = c.id and p.user_id = ${userId}
			where (vm.id is not null or nm.id is not null) and ${accessible(hasFullAccess)} and not ${isProgram}
			order by "review",
				case when coalesce(p.video_completed or p.note_completed, false) then p.updated_at end,
				${rank},
				(s.id is not distinct from ${lastSubtest(userId)}) desc,
				s."order", c.type, c."order"
			limit 1
		`),
  );
  if (!row) return null;
  return {
    contentId: Number(row.contentId),
    title: row.title,
    shortName: row.shortName,
    hasVideo: Boolean(row.hasVideo),
    review: Boolean(row.review),
    focus: focusOf(row),
  };
}

/**
 * Latihan berikutnya yang belum selesai: yang setengah jalan dulu, lalu subtes terlemah,
 * lalu materi yang sudah dipelajari.
 * Kalau semua selesai, yang paling lama dikerjakan ditawarkan untuk diulang.
 */
export async function findNextPractice(
  db: DrizzleDatabase,
  userId: string,
  hasFullAccess: boolean,
  weakSubtests: readonly string[] = [],
) {
  const rank = weakRank(weakSubtests);
  const row = firstRow(
    await db.execute(sql`
			select c.id as "contentId", c.title, s.short_name as "shortName",
				count(a.question_id) >= count(*) as "review",
				case when ${rank} is not null then s.name end as "focus"
			from content_item c
			join subtest s on s.id = c.subtest_id
			join content_practice_questions q on q.content_item_id = c.id
			left join content_practice_answer a on a.content_item_id = c.id and a.question_id = q.question_id
				and a.user_id = ${userId} and a.archived_at is null
			left join user_progress p on p.content_item_id = c.id and p.user_id = ${userId}
			where ${accessible(hasFullAccess)}
			group by c.id, s.id, p.id
			order by "review",
				case when count(a.question_id) >= count(*) then max(a.answered_at) end,
				(count(a.question_id) > 0) desc,
				${rank},
				coalesce(p.video_completed or p.note_completed, false) desc,
				(s.id is not distinct from ${lastSubtest(userId)}) desc,
				s."order", c.type, c."order"
			limit 1
		`),
  );
  if (!row) return null;
  return {
    contentId: Number(row.contentId),
    title: row.title,
    shortName: row.shortName,
    review: Boolean(row.review),
    focus: focusOf(row),
  };
}

/** Apakah hari ini sudah membuka materi biasa, dan kode kelas program yang terakhir dibuka hari ini. */
export async function findStudiedToday(db: DrizzleDatabase, userId: string, start: Date) {
  const studied = sql`from user_progress p
		join content_item c on c.id = p.content_item_id
		join subtest s on s.id = c.subtest_id
		where p.user_id = ${userId} and (p.video_completed or p.note_completed)
			and p.updated_at >= ${start.toISOString()}`;
  const row = firstRow(
    await db.execute(sql`
			select exists (select 1 ${studied} and not ${isProgram}) as "material",
				(select s.short_name ${studied} and ${isProgram} order by p.updated_at desc limit 1) as "program"
		`),
  ) as unknown as { material: boolean; program: string | null } | null;
  return { material: Boolean(row?.material), programName: row?.program ?? null };
}

/**
 * Materi program berikutnya: dari program giliran hari ini kalau bisa diakses, yang belum dibuka dulu.
 * Kalau sudah habis, yang paling lama tidak disentuh ditawarkan untuk diulang.
 */
export async function findNextProgram(db: DrizzleDatabase, userId: string, hasFullAccess: boolean, todays: string) {
  const row = firstRow(
    await db.execute(sql`
			select c.id as "contentId", c.title, s.short_name as "shortName",
				vm.id is not null as "hasVideo",
				coalesce(p.video_completed or p.note_completed, false) as "review"
			from content_item c
			join subtest s on s.id = c.subtest_id
			left join video_material vm on vm.content_item_id = c.id
			left join note_material nm on nm.content_item_id = c.id
			left join user_progress p on p.content_item_id = c.id and p.user_id = ${userId}
			where (vm.id is not null or nm.id is not null) and ${accessible(hasFullAccess)} and ${isProgram}
			order by (s.short_name = ${todays}) desc,
				"review",
				case when coalesce(p.video_completed or p.note_completed, false) then p.updated_at end,
				s."order", c."order"
			limit 1
		`),
  );
  if (!row) return null;
  return {
    contentId: Number(row.contentId),
    title: row.title,
    shortName: row.shortName,
    hasVideo: Boolean(row.hasVideo),
    review: Boolean(row.review),
  };
}
