import { hitungRataRataSkor, hitungSkorSkala, SKOR_MAKSIMUM } from "./logic";

const JUMLAH_SUBTES_TERLEMAH = 3;

export type SesiSelesai = {
  sesiId: string;
  /** Minimal satu soal dijawab. Percobaan yang dibuka lalu ditinggal tidak dianggap hasil. */
  adaJawaban: boolean;
  tryoutId: string;
  judul: string;
  waktu: Date;
  jumlahSubtes: number;
  subtes: Array<{
    subtesId: string;
    namaSubtes: string;
    urutan: number;
    poinDidapat: number | null;
    poinMaksimal: number;
  }>;
};

function nilaiSesi({ subtes, jumlahSubtes, adaJawaban: _adaJawaban, ...sesi }: SesiSelesai) {
  const skorSubtes = [...subtes]
    .sort((a, b) => a.urutan - b.urutan)
    .map((item) => ({
      subtesId: item.subtesId,
      namaSubtes: item.namaSubtes,
      skor: hitungSkorSkala(item.poinDidapat ?? 0, item.poinMaksimal),
    }));

  return {
    ...sesi,
    totalSkor: hitungRataRataSkor(
      skorSubtes.map((item) => item.skor),
      jumlahSubtes,
    ),
    subtes: skorSubtes,
  };
}

/**
 * Susun perkembangan siswa dari try out yang sudah selesai.
 * Rumus skor sengaja memakai fungsi yang sama dengan halaman hasil, supaya angkanya tidak pernah berbeda.
 */
export function susunPerkembangan(daftarSesi: SesiSelesai[]) {
  // Percobaan kosong bernilai 200 bukan karena kemampuan siswa, jadi tidak boleh menarik grafik dan ringkasan.
  const riwayat = daftarSesi
    .filter((sesi) => sesi.adaJawaban)
    .map(nilaiSesi)
    .sort((a, b) => a.waktu.getTime() - b.waktu.getTime());
  const terakhir = riwayat.at(-1);
  const sebelumnya = riwayat.at(-2);

  return {
    riwayat,
    // Dihitung dari seluruh riwayat, karena tampilan awal hanya memuat beberapa try out terbaru.
    ringkasan: terakhir
      ? {
          skorTerakhir: terakhir.totalSkor,
          skorTertinggi: Math.max(...riwayat.map((item) => item.totalSkor)),
          jumlah: riwayat.length,
        }
      : null,
    selisihTerakhir: terakhir && sebelumnya ? terakhir.totalSkor - sebelumnya.totalSkor : null,
    // Array.sort stabil: skor yang sama tetap mengikuti urutan subtes.
    subtesTerlemah: (terakhir?.subtes ?? [])
      .filter((item) => item.skor < SKOR_MAKSIMUM)
      .sort((a, b) => a.skor - b.skor)
      .slice(0, JUMLAH_SUBTES_TERLEMAH),
    kosong: daftarSesi.filter((sesi) => !sesi.adaJawaban).map((sesi) => sesi.sesiId),
  };
}
