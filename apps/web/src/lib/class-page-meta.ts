import { createMeta } from "./seo-utils";

type ClassSection = "Kelas" | "Materi" | "Video" | "Catatan" | "Latihan Soal";

// Judul dibentuk dari URL saja, tanpa menunggu data materi, jadi pindah halaman tidak jadi lebih lambat.
export function classPageMeta(shortName: string, section: ClassSection) {
  return createMeta({ title: `${section} ${shortName.toUpperCase()}`, noIndex: true });
}
