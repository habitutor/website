import { normalizeName } from "@habitutor/shared/passing-grade-import";
import { suggestUniversityName } from "@habitutor/shared/university-aliases";

/** Berapa try out terakhir yang dirata-rata, supaya satu hasil kebetulan jelek atau bagus tidak terlalu berpengaruh. */
export const RECENT_TRYOUTS = 3;

type Session = { judul: string; totalSkor: number; status: string; mulaiAt: Date | string };

/** Try out TKA dan ujian mandiri punya skala berbeda, jadi tidak dibandingkan dengan passing grade UTBK. */
const isUtbk = (judul: string) => !/mandiri/i.test(judul) && !/\btka\b/i.test(judul);

export function recentUtbkScore(history: Session[]) {
  const finished = history
    .filter((s) => s.status !== "berjalan" && isUtbk(s.judul))
    .sort((a, b) => new Date(b.mulaiAt).getTime() - new Date(a.mulaiAt).getTime())
    .slice(0, RECENT_TRYOUTS);
  if (finished.length === 0) return null;
  const total = finished.reduce((sum, s) => sum + s.totalSkor, 0);
  return { score: Math.round(total / finished.length), count: finished.length };
}

export function compareWithTarget(score: number, passedGrade: number) {
  return score >= passedGrade
    ? { status: "above" as const, points: score - passedGrade }
    : { status: "below" as const, points: passedGrade - score };
}

type University = {
  id: number;
  namaUniv: string;
  programStudi: Array<{ id: number; nama: string; passedGrade: number }>;
};

/** Awalan yang sering ikut diketik siswa, misalnya "S1 Hukum" atau "Prodi Hukum". */
const programName = (name: string) => normalizeName(name).replace(/^(s1|d3|d4|prodi|program studi|jurusan)\s+/, "");

/** Kampus dan jurusan impian dari profil yang cocok dengan data passing grade. Hanya nama yang sama persis. */
export function matchProfileTarget(
  profile: { dreamCampus?: string | null; dreamMajor?: string | null },
  universities: University[],
): { university?: University; prodi?: University["programStudi"][number] } {
  if (!profile.dreamCampus) return {};
  const campus = normalizeName(suggestUniversityName(profile.dreamCampus, universities) ?? profile.dreamCampus);
  const university = universities.find((univ) => normalizeName(univ.namaUniv) === campus);
  if (!university) return {};
  const major = profile.dreamMajor ? programName(profile.dreamMajor) : "";
  const prodi = major ? university.programStudi.find((item) => programName(item.nama) === major) : undefined;
  return prodi ? { university, prodi } : { university };
}
