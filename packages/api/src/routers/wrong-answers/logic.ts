export type WrongSource = "tryout" | "kelas" | "brainGym" | "paket";

export type AnswerRow = {
  /** "q:<id>" untuk bank soal, "t:<uuid>" untuk soal try out. */
  key: string;
  source: WrongSource;
  sourceName: string;
  subtest: string | null;
  correct: boolean;
  answeredAt: Date;
  /** Id pilihan yang dipilih siswa pada jawaban ini. */
  chosenId?: string;
};

export const MAX_WRONG = 300;

/** Per soal dipakai jawaban terbaru; soal masuk daftar kalau jawaban itu salah. Terbaru di atas. */
export function pickWrong(rows: AnswerRow[], limit = MAX_WRONG) {
  const latest = new Map<string, AnswerRow>();
  for (const row of rows) {
    const seen = latest.get(row.key);
    if (!seen || row.answeredAt > seen.answeredAt) latest.set(row.key, row);
  }
  return [...latest.values()]
    .filter((row) => !row.correct)
    .sort((a, b) => b.answeredAt.getTime() - a.answeredAt.getTime())
    .slice(0, limit);
}
