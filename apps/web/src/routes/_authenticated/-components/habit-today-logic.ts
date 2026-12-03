export type HabitStatus = { brainGym: boolean; material: boolean; practice: boolean };

export type RecentContent = {
  contentId: number;
  contentTitle: string;
  subtestShortName: string;
  hasVideo: boolean;
  hasNote: boolean;
  hasPracticeQuestions: boolean;
};

export type HabitItem = {
  key: keyof HabitStatus;
  label: string;
  /** Keterangan kecil di bawah label, misalnya judul materi yang dituju. */
  hint?: string;
  done: boolean;
  to: string;
};

/** Tiga habit harian dan tujuan tautannya. Materi dan latihan diarahkan ke materi terakhir yang dibuka. */
export function habitItems(status: HabitStatus, recent: RecentContent | undefined): HabitItem[] {
  const base = recent ? `/classes/${recent.subtestShortName}/${recent.contentId}` : null;
  const materialTab = recent?.hasVideo ? "video" : recent?.hasNote ? "notes" : null;

  return [
    {
      key: "brainGym",
      label: "Brain Gym",
      hint: "5 soal, 10 menit",
      done: status.brainGym,
      to: "/dashboard/flashcard",
    },
    {
      key: "material",
      label: "Belajar 1 materi",
      hint: recent?.contentTitle,
      done: status.material,
      to: base && materialTab ? `${base}/${materialTab}` : recent ? `/classes/${recent.subtestShortName}` : "/classes",
    },
    {
      key: "practice",
      label: "Kerjakan latihan soal kelas",
      done: status.practice,
      to:
        base && recent?.hasPracticeQuestions
          ? `${base}/latihan-soal`
          : recent
            ? `/classes/${recent.subtestShortName}`
            : "/classes",
    },
  ];
}

/** Posisi hari ini di `weekDays` (Senin = 0), dihitung menurut tanggal Jakarta (UTC+7). */
export function jakartaWeekdayIndex(now: Date) {
  const jakarta = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  return (jakarta.getUTCDay() + 6) % 7;
}
