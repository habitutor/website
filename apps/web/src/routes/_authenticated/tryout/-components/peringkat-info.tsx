type Posisi = {
  posisi: number;
  jumlahPeserta: number;
  persenTeratas: number | null;
  dariPercobaanPertama: boolean;
  skorAcuan: number;
};

const angka = (nilai: number) => nilai.toLocaleString("id-ID");

/** Baris peringkat di kartu biru halaman hasil. Teks putih, jadi hanya dipakai di atas latar gelap. */
export function PeringkatInfo({ posisi }: { posisi: Posisi }) {
  if (posisi.jumlahPeserta === 1) {
    return (
      <p className="relative mt-3 text-sm font-semibold text-white">
        Kamu peserta pertama yang menyelesaikan try out ini.
      </p>
    );
  }

  return (
    <div className="relative mt-3 space-y-1">
      <p className="text-sm text-white">
        Peringkat <span className="font-extrabold tabular-nums">{angka(posisi.posisi)}</span> dari{" "}
        <span className="tabular-nums">{angka(posisi.jumlahPeserta)}</span> peserta
        {posisi.persenTeratas !== null && (
          <>
            {", "}
            <span className="font-extrabold">masuk {posisi.persenTeratas}% teratas</span>
          </>
        )}
      </p>
      {!posisi.dariPercobaanPertama && (
        <p className="text-xs text-white/90">
          Peringkat memakai percobaan pertamamu (skor {posisi.skorAcuan}), supaya adil untuk semua peserta.
        </p>
      )}
    </div>
  );
}
