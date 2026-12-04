export type HabitKey = "brainGym" | "material" | "practice";

export type HabitTarget = {
  contentId: number;
  title: string;
  shortName: string;
  hasVideo?: boolean;
  review: boolean;
};

export type HabitData = Record<HabitKey, boolean> & {
  nextMaterial?: HabitTarget | null;
  nextPractice?: HabitTarget | null;
};

export type HabitItem = {
  key: HabitKey;
  label: string;
  /** Keterangan kecil di bawah label, misalnya judul materi yang dituju. */
  hint: string;
  done: boolean;
  to: string;
};

const DONE_HINT = "Beres hari ini";
const classPath = (target: HabitTarget) => `/classes/${target.shortName}/${target.contentId}`;

/** Tiga habit harian dan tujuan tautannya: yang berikutnya belum dikerjakan, atau diulang kalau sudah habis. */
export function habitItems(data: HabitData): HabitItem[] {
  const { nextMaterial, nextPractice } = data;

  return [
    {
      key: "brainGym",
      label: "Brain Gym",
      hint: data.brainGym ? DONE_HINT : "5 soal, 10 menit",
      done: data.brainGym,
      to: data.brainGym ? "/dashboard/flashcard/result" : "/dashboard/flashcard",
    },
    {
      key: "material",
      label: !data.material && nextMaterial?.review ? "Ulang 1 materi" : "Belajar 1 materi",
      hint: data.material ? DONE_HINT : (nextMaterial?.title ?? "Pilih materi di kelas"),
      done: data.material,
      to: nextMaterial ? `${classPath(nextMaterial)}/${nextMaterial.hasVideo ? "video" : "notes"}` : "/classes",
    },
    {
      key: "practice",
      label: !data.practice && nextPractice?.review ? "Ulangi latihan" : "Latihan soal kelas",
      hint: data.practice
        ? DONE_HINT
        : nextPractice?.review
          ? "Tekan Ulangi di halaman latihan"
          : (nextPractice?.title ?? "Pilih latihan di kelas"),
      done: data.practice,
      to: nextPractice ? `${classPath(nextPractice)}/latihan-soal` : "/classes",
    },
  ];
}

/** Posisi hari ini di `weekDays` (Senin = 0), dihitung menurut tanggal Jakarta (UTC+7). */
export function jakartaWeekdayIndex(now: Date) {
  const jakarta = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  return (jakarta.getUTCDay() + 6) % 7;
}
