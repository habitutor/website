export type HabitKey = "brainGym" | "material" | "practice" | "program";

export type HabitTarget = {
  contentId: number;
  title: string;
  shortName: string;
  hasVideo?: boolean;
  review: boolean;
  /** Nama subtes kalau dipilih dari subtes terlemah di try out terakhir. */
  focus?: string | null;
};

export type HabitData = Record<HabitKey, boolean> & {
  nextMaterial?: HabitTarget | null;
  nextPractice?: HabitTarget | null;
  nextProgram?: HabitTarget | null;
  /** Kode kelas program yang sudah dibuka hari ini. */
  programName?: string | null;
  /** Kemajuan bonus Streak Save minggu ini. Kosong kalau API-nya belum tayang atau gagal dibaca. */
  bonus?: WeeklyBonus | null;
};

export type WeeklyBonus = {
  days: number;
  needed: number;
  /** Hari ini sudah tercatat sebagai hari misi lengkap. */
  todayCounted: boolean;
  saveGranted: boolean;
  /** Senin sampai Minggu: semua misi hari itu tuntas. Kosong dari server versi lama. */
  weekDays?: boolean[];
};

export type HabitItem = {
  key: HabitKey;
  label: string;
  /** Keterangan kecil di bawah label, misalnya judul materi yang dituju. */
  hint: string;
  /** Kode subtes yang perlu dikejar, alasan misi ini dipilih. Hanya untuk misi yang belum selesai. */
  focus?: string;
  done: boolean;
  to: string;
};

const DONE_HINT = "Selesai hari ini";
const PROGRAM_NAMES: Record<string, string> = { LBI: "Reading Habits", LBing: "Mabok Vocab", HAB: "Anti Burnout" };
const classPath = (target: HabitTarget) => `/classes/${target.shortName}/${target.contentId}`;

/** Misi habit harian dan tujuan tautannya: yang berikutnya belum dikerjakan, atau diulang kalau sudah habis. */
export function habitItems(data: HabitData, totalScore = 0): HabitItem[] {
  const { nextMaterial, nextPractice, nextProgram } = data;

  const items: HabitItem[] = [
    {
      key: "brainGym",
      label: "Brain Gym",
      hint: totalScore
        ? `${data.brainGym ? "Selesai" : "5 soal"}, total skor ${totalScore}`
        : data.brainGym
          ? DONE_HINT
          : "5 soal, 10 menit",
      done: data.brainGym,
      to: data.brainGym ? "/dashboard/flashcard/result" : "/dashboard/flashcard",
    },
    {
      key: "material",
      label: !data.material && nextMaterial?.review ? "Ulang 1 materi" : "Belajar 1 materi",
      hint: data.material ? DONE_HINT : (nextMaterial?.title ?? "Pilih materi di kelas"),
      focus: !data.material && nextMaterial?.focus ? nextMaterial.shortName : undefined,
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
      focus: !data.practice && nextPractice?.focus ? nextPractice.shortName : undefined,
      done: data.practice,
      to: nextPractice ? `${classPath(nextPractice)}/latihan-soal` : "/classes",
    },
  ];

  // Siswa tanpa program yang bisa dibuka tidak diberi misi yang mustahil diselesaikan.
  if (data.program || nextProgram) {
    const shortName = (data.program && data.programName) || nextProgram?.shortName;
    const name = (shortName && PROGRAM_NAMES[shortName]) || "Program habit";
    items.push({
      key: "program",
      label: name,
      hint: data.program ? DONE_HINT : `${nextProgram?.review ? "Ulang: " : ""}${nextProgram?.title ?? ""}`,
      done: data.program,
      // Tautan harus menuju program yang namanya tertulis; kalau beda dengan giliran hari ini, ke kelasnya.
      to:
        nextProgram && nextProgram.shortName === shortName
          ? `${classPath(nextProgram)}/${nextProgram.hasVideo ? "video" : "notes"}`
          : shortName
            ? `/classes/${shortName}`
            : "/classes",
    });
  }

  return items;
}

/** Lanjutan kalimat "Semua misi tuntas X/5 hari ·" di baris streak. `weekday` mengikuti `jakartaWeekdayIndex`. */
export function bonusMessage({ days, needed, todayCounted, saveGranted }: WeeklyBonus, weekday: number) {
  if (saveGranted) return "pelindung streak +1";
  if (days >= needed) return "pelindung streak sudah penuh";

  const daysLeft = 7 - weekday - (todayCounted ? 1 : 0);
  if (needed - days > daysLeft) return "minggu ini terlewat, mulai lagi Senin";
  return "dapat 1 pelindung streak";
}

/** Posisi hari ini di `weekDays` (Senin = 0), dihitung menurut tanggal Jakarta (UTC+7). */
export function jakartaWeekdayIndex(now: Date) {
  const jakarta = new Date(now.getTime() + 7 * 60 * 60 * 1000);
  return (jakarta.getUTCDay() + 6) % 7;
}
