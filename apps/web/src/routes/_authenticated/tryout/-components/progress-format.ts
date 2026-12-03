export type TitikSkor = { nomor: number; sesiId: string; judul: string; skor: number; waktu: Date };

export function formatTanggal(waktu: Date) {
  return new Date(waktu).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}
