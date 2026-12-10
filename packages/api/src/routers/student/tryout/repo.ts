import { type DrizzleDatabase, db as defaultDb } from "@habitutor/db";
import {
  tryout,
  tryoutJawaban,
  tryoutSesi,
  tryoutSesiSoal,
  tryoutSesiSubtes,
  tryoutSoal,
  tryoutSubtes,
} from "@habitutor/db/schema/tryout";
import { user } from "@habitutor/db/schema/user";
import { and, desc, eq, gt } from "drizzle-orm";
import {
  assertPemilikSesi,
  assertSubtesMasihBerjalan,
  fisherYatesShuffle,
  hitungSkorSkala,
  TryoutError,
} from "./logic";
import { canViewFreemiumPembahasan } from "./freemium-logic";
import { peringkatRepo } from "./peringkat-repo";
import { getSkalaTryout, hitungTotalSkorSkala } from "./skala";
import { freemiumRepo } from "./freemium-repo";

type TryoutQuestionItem = {
  sesiSoalId: string;
  soalId: string;
  pertanyaan: string;
  gambarUrl: string | null;
  tipe: "pilgan" | "multiple";
  poin: number;
  pilihan: Array<{
    id: string;
    label: string;
    isi: string;
    gambarUrl: string | null;
  }>;
  jawaban_dipilih: string | null;
  jawaban_dipilih_multi: string[];
  is_ragu: boolean;
};

async function ensureSesiSoalForSubtes({
  db,
  sesiSubtesId,
  subtesId,
}: {
  db: DrizzleDatabase;
  sesiSubtesId: string;
  subtesId: string;
}) {
  const existingSoal = await db.query.tryoutSesiSoal.findFirst({
    where: eq(tryoutSesiSoal.sesiSubtesId, sesiSubtesId),
  });

  if (existingSoal) return;

  const soalList = await db.query.tryoutSoal.findMany({
    where: eq(tryoutSoal.subtesId, subtesId),
  });

  if (soalList.length === 0) {
    throw new TryoutError("BAD_REQUEST", "Tidak ada soal untuk subtes ini");
  }

  const shuffledSoal = fisherYatesShuffle(soalList);
  await db.insert(tryoutSesiSoal).values(
    shuffledSoal.map((soal, index) => ({
      sesiSubtesId,
      soalId: soal.id,
      urutanTampil: index + 1,
      isDijawab: false,
      isRagu: false,
    })),
  );
}

export const tryoutRepo = {
  /**
   * List tryout yang sudah dipublish
   */
  listPublishedTryouts: async ({ db = defaultDb }: { db?: DrizzleDatabase }) => {
    const tryouts = await db.query.tryout.findMany({
      where: eq(tryout.status, "published"),
      orderBy: (t) => [desc(t.createdAt)],
      with: {
        subtes: {
          columns: {
            id: true,
            jumlahSoal: true,
            durasiMenit: true,
          },
        },
      },
    });

    return tryouts.map((t) => ({
      id: t.id,
      judul: t.judul,
      deskripsi: t.deskripsi,
      mulaiAt: t.mulaiAt,
      selesaiAt: t.selesaiAt,
      totalSubtes: t.subtes.length,
      totalSoal: t.subtes.reduce((sum, s) => sum + s.jumlahSoal, 0),
      totalDurasi: t.subtes.reduce((sum, s) => sum + s.durasiMenit, 0),
      createdAt: t.createdAt,
    }));
  },

  /**
   * List subtes berdasarkan tryout ID
   */
  listSubtesByTryout: async ({ db = defaultDb, tryoutId }: { db?: DrizzleDatabase; tryoutId: string }) => {
    return db.query.tryoutSubtes.findMany({
      where: eq(tryoutSubtes.tryoutId, tryoutId),
      orderBy: (s) => [s.urutan],
    });
  },

  /**
   * Mulai tryout - buat sesi baru atau return existing
   */
  startTryout: async ({
    db = defaultDb,
    userId,
    tryoutId,
  }: {
    db?: DrizzleDatabase;
    userId: string;
    tryoutId: string;
  }) => {
    // Cek apakah sesi sudah ada
    const existingSesi = await db.query.tryoutSesi.findFirst({
      where: and(eq(tryoutSesi.userId, userId), eq(tryoutSesi.tryoutId, tryoutId), eq(tryoutSesi.status, "berjalan")),
      orderBy: (ts) => [desc(ts.createdAt)],
    });

    if (existingSesi) {
      const latestSubtes = await db.query.tryoutSesiSubtes.findFirst({
        where: eq(tryoutSesiSubtes.sesiId, existingSesi.id),
        orderBy: (st) => [desc(st.urutanPengerjaan)],
      });

      const now = new Date();
      const canResumeExistingSession =
        latestSubtes !== undefined &&
        latestSubtes !== null &&
        latestSubtes.status === "berjalan" &&
        latestSubtes.deadlineAt > now;

      if (canResumeExistingSession) {
        return { sesi: existingSesi, sesiSubtes: latestSubtes };
      }
    }

    // Buat sesi baru
    const newSesiArray = await db
      .insert(tryoutSesi)
      .values({
        userId,
        tryoutId,
        mulaiAt: new Date(),
        status: "berjalan",
      })
      .returning();

    if (!newSesiArray[0]) {
      throw new Error("Gagal membuat sesi");
    }
    const newSesi = newSesiArray[0];

    // Ambil subtes pertama
    const firstSubtes = await db.query.tryoutSubtes.findFirst({
      where: eq(tryoutSubtes.tryoutId, tryoutId),
      orderBy: (s) => [s.urutan],
    });

    if (!firstSubtes) {
      throw new TryoutError("BAD_REQUEST", "Tidak ada subtes di tryout ini");
    }

    // Buat sesi_subtes untuk subtes pertama
    const durationMs = firstSubtes.durasiMenit * 60 * 1000;
    const now = new Date();

    const newSesiSubtesArray = await db
      .insert(tryoutSesiSubtes)
      .values({
        sesiId: newSesi.id,
        subtesId: firstSubtes.id,
        urutanPengerjaan: 1,
        mulaiAt: now,
        deadlineAt: new Date(now.getTime() + durationMs),
        status: "berjalan",
      })
      .returning();

    if (!newSesiSubtesArray[0]) {
      throw new Error("Gagal membuat sesi subtes");
    }
    const newSesiSubtes = newSesiSubtesArray[0];

    await ensureSesiSoalForSubtes({
      db,
      sesiSubtesId: newSesiSubtes.id,
      subtesId: firstSubtes.id,
    });

    return { sesi: newSesi, sesiSubtes: newSesiSubtes };
  },

  /**
   * Ambil soal berdasarkan sesi_subtes_id
   */
  getQuestions: async ({
    db = defaultDb,
    userId,
    sesiSubtesId,
  }: {
    db?: DrizzleDatabase;
    userId: string;
    sesiSubtesId: string;
  }): Promise<TryoutQuestionItem[]> => {
    const sesiSubtes = await db.query.tryoutSesiSubtes.findFirst({
      where: eq(tryoutSesiSubtes.id, sesiSubtesId),
      columns: { subtesId: true },
      with: { sesi: { columns: { userId: true } } },
    });
    if (!sesiSubtes) {
      throw new TryoutError("NOT_FOUND", "Sesi subtes tidak ditemukan");
    }
    assertPemilikSesi(sesiSubtes.sesi.userId, userId);

    const sesiSoalList = await db.query.tryoutSesiSoal.findMany({
      where: eq(tryoutSesiSoal.sesiSubtesId, sesiSubtesId),
      orderBy: (ss) => [ss.urutanTampil],
      with: {
        soal: {
          with: {
            pilihanJawaban: {
              columns: {
                id: true,
                label: true,
                isi: true,
                gambarUrl: true,
                // isBenar TIDAK diikutkan di response
              },
              orderBy: (pj) => [pj.label],
            },
          },
        },
        sesiSubtes: {
          columns: {
            sesiId: true,
          },
        },
      },
    });

    if (sesiSoalList.length === 0) {
      await ensureSesiSoalForSubtes({
        db,
        sesiSubtesId,
        subtesId: sesiSubtes.subtesId,
      });

      return tryoutRepo.getQuestions({ db, userId, sesiSubtesId });
    }

    // Ambil jawaban yang sudah dipilih
    const sesiId = sesiSoalList[0]?.sesiSubtes.sesiId;
    const jawabanMap = new Map<string, { pilihanId: string | null; pilihanIds: string[] }>();
    if (sesiId) {
      const jawaban = await db.query.tryoutJawaban.findMany({
        where: eq(tryoutJawaban.sesiId, sesiId),
        columns: {
          sesiSoalId: true,
          pilihanId: true,
          pilihanIds: true,
        },
      });

      jawaban.forEach((j) => {
        jawabanMap.set(j.sesiSoalId, {
          pilihanId: j.pilihanId,
          pilihanIds: j.pilihanIds ?? [],
        });
      });
    }

    return sesiSoalList.map((ss) => ({
      sesiSoalId: ss.id,
      soalId: ss.soalId,
      pertanyaan: ss.soal.pertanyaan,
      gambarUrl: ss.soal.gambarUrl,
      tipe: ss.soal.tipe,
      poin: ss.soal.poin,
      pilihan: ss.soal.pilihanJawaban,
      jawaban_dipilih: jawabanMap.get(ss.id)?.pilihanId ?? null,
      jawaban_dipilih_multi: jawabanMap.get(ss.id)?.pilihanIds ?? [],
      is_ragu: ss.isRagu,
    }));
  },

  /**
   * Submit jawaban per soal (upsert)
   */

  submitAnswer: async ({
    db = defaultDb,
    userId,
    sesiId,
    sesiSoalId,
    pilihanId,
    pilihanIds,
    isRagu,
  }: {
    db?: DrizzleDatabase;
    userId: string;
    sesiId: string;
    sesiSoalId: string;
    pilihanId: string | null;
    pilihanIds?: string[] | null;
    isRagu: boolean;
  }) => {
    const sesiSoal = await db.query.tryoutSesiSoal.findFirst({
      where: eq(tryoutSesiSoal.id, sesiSoalId),
      with: {
        soal: {
          with: {
            pilihanJawaban: true,
          },
        },
        sesiSubtes: {
          with: { sesi: { columns: { userId: true } } },
        },
      },
    });

    if (!sesiSoal || sesiSoal.sesiSubtes.sesiId !== sesiId) {
      throw new TryoutError("NOT_FOUND", "Sesi soal tidak ditemukan");
    }
    assertPemilikSesi(sesiSoal.sesiSubtes.sesi.userId, userId);
    assertSubtesMasihBerjalan(sesiSoal.sesiSubtes);

    const isMultiple = sesiSoal.soal.tipe === "multiple";
    const selectedIds = isMultiple ? [...new Set(pilihanIds ?? [])] : [];

    let savedPilihanId: string | null = null;
    let savedPilihanIds: string[] | null = null;
    let isBenar = false;
    let poinDapat = 0;

    if (isMultiple) {
      const pilihanBenar = sesiSoal.soal.pilihanJawaban
        .filter((pilihan) => pilihan.isBenar)
        .map((pilihan) => pilihan.id);

      const pilihanValid = new Set(sesiSoal.soal.pilihanJawaban.map((pilihan) => pilihan.id));

      if (selectedIds.some((id) => !pilihanValid.has(id))) {
        throw new TryoutError("BAD_REQUEST", "Pilihan jawaban tidak sesuai dengan soal");
      }

      savedPilihanIds = selectedIds.length > 0 ? selectedIds : null;

      isBenar =
        pilihanBenar.length > 0 &&
        pilihanBenar.length === selectedIds.length &&
        pilihanBenar.every((id) => selectedIds.includes(id));

      if (isBenar) {
        poinDapat = sesiSoal.soal.poin;
      }
    } else {
      savedPilihanId = pilihanId;

      const pilihan = savedPilihanId
        ? sesiSoal.soal.pilihanJawaban.find((item) => item.id === savedPilihanId)
        : undefined;

      if (savedPilihanId && !pilihan) {
        throw new TryoutError("BAD_REQUEST", "Pilihan jawaban tidak sesuai dengan soal");
      }

      isBenar = pilihan?.isBenar ?? false;

      if (isBenar) {
        poinDapat = sesiSoal.soal.poin;
      }
    }

    const isDijawab = isMultiple ? selectedIds.length > 0 : savedPilihanId !== null;

    const existingJawaban = await db.query.tryoutJawaban.findFirst({
      where: eq(tryoutJawaban.sesiSoalId, sesiSoalId),
    });

    const jawabanValues = {
      pilihanId: savedPilihanId,
      pilihanIds: savedPilihanIds,
      isBenar,
      poinDapat,
      dijawabAt: isDijawab ? new Date() : null,
    };

    let result;

    if (existingJawaban) {
      [result] = await db
        .update(tryoutJawaban)
        .set(jawabanValues)
        .where(eq(tryoutJawaban.sesiSoalId, sesiSoalId))
        .returning();
    } else {
      [result] = await db
        .insert(tryoutJawaban)
        .values({
          sesiId,
          sesiSoalId,
          ...jawabanValues,
        })
        .returning();
    }

    await db
      .update(tryoutSesiSoal)
      .set({
        isDijawab,
        isRagu,
      })
      .where(eq(tryoutSesiSoal.id, sesiSoalId));

    return result;
  },

  /**
   * Submit subtes - hitung skor, update status, cek subtes berikutnya
   */
  submitSubtest: async ({
    db = defaultDb,
    userId,
    sesiSubtesId,
    isExpired = false,
  }: {
    db?: DrizzleDatabase;
    userId: string;
    sesiSubtesId: string;
    isExpired?: boolean;
  }) => {
    // Ambil sesi_subtes dengan relasi
    const sesiSubtes = await db.query.tryoutSesiSubtes.findFirst({
      where: eq(tryoutSesiSubtes.id, sesiSubtesId),
      with: {
        sesi: true,
        subtes: true,
      },
    });

    if (!sesiSubtes) {
      throw new TryoutError("NOT_FOUND", "Sesi subtes tidak ditemukan");
    }

    assertPemilikSesi(sesiSubtes.sesi.userId, userId);

    // Subtes yang sudah ditutup tidak dinilai ulang; cukup kembalikan hasil lamanya.
    const alreadyClosed = sesiSubtes.status !== "berjalan";
    let updatedSesiSubtes: typeof tryoutSesiSubtes.$inferSelect = sesiSubtes;

    if (!alreadyClosed) {
      // Hitung skor untuk subtes ini
      const jawabanList = await db
        .select()
        .from(tryoutJawaban)
        .innerJoin(tryoutSesiSoal, eq(tryoutJawaban.sesiSoalId, tryoutSesiSoal.id))
        .where(eq(tryoutSesiSoal.sesiSubtesId, sesiSubtesId));

      const totalSkor = jawabanList.reduce((sum, record) => {
        return sum + (record.tryout_jawaban.poinDapat || 0);
      }, 0);

      // Cek apakah lulus
      const nilaiMinimum = sesiSubtes.subtes.nilaiMinimum || 0;
      const isLulus = totalSkor >= nilaiMinimum;

      // Update sesi_subtes
      const updatedSesiSubtesArray = await db
        .update(tryoutSesiSubtes)
        .set({
          skorSubtes: totalSkor,
          isLulus,
          status: isExpired ? "expired" : "selesai",
          selesaiAt: new Date(),
        })
        .where(eq(tryoutSesiSubtes.id, sesiSubtesId))
        .returning();

      if (!updatedSesiSubtesArray[0]) {
        throw new Error("Gagal update sesi subtes");
      }
      updatedSesiSubtes = updatedSesiSubtesArray[0];
    }

    // Cek subtes berikutnya
    const nextSubtes = await db.query.tryoutSubtes.findFirst({
      where: and(
        eq(tryoutSubtes.tryoutId, sesiSubtes.sesi.tryoutId),
        gt(tryoutSubtes.urutan, sesiSubtes.subtes.urutan),
      ),
      orderBy: (s) => [s.urutan],
    });

    let nextSesiSubtes = null;

    if (nextSubtes) {
      // Cek apakah sudah ada sesi_subtes untuk subtes berikutnya
      const existingNextSesiSubtes = await db.query.tryoutSesiSubtes.findFirst({
        where: and(eq(tryoutSesiSubtes.sesiId, sesiSubtes.sesi.id), eq(tryoutSesiSubtes.subtesId, nextSubtes.id)),
      });

      if (!existingNextSesiSubtes) {
        // Buat sesi_subtes baru untuk subtes berikutnya
        const durationMs = nextSubtes.durasiMenit * 60 * 1000;
        const now = new Date();

        const createdArray = await db
          .insert(tryoutSesiSubtes)
          .values({
            sesiId: sesiSubtes.sesi.id,
            subtesId: nextSubtes.id,
            urutanPengerjaan: sesiSubtes.urutanPengerjaan + 1,
            mulaiAt: now,
            deadlineAt: new Date(now.getTime() + durationMs),
            status: "berjalan",
          })
          .returning();

        if (!createdArray[0]) {
          throw new Error("Gagal membuat sesi subtes berikutnya");
        }
        const created = createdArray[0];

        nextSesiSubtes = created;
      } else {
        nextSesiSubtes = existingNextSesiSubtes;
      }

      await ensureSesiSoalForSubtes({
        db,
        sesiSubtesId: nextSesiSubtes.id,
        subtesId: nextSubtes.id,
      });
    } else if (!alreadyClosed) {
      await db
        .update(tryoutSesi)
        .set({
          status: isExpired ? "expired" : "selesai",
          selesaiAt: new Date(),
        })
        .where(eq(tryoutSesi.id, sesiSubtes.sesi.id));
    }

    return {
      alreadyClosed,
      currentSubtes: {
        id: updatedSesiSubtes.id,
        skorSubtes: updatedSesiSubtes.skorSubtes,
        isLulus: updatedSesiSubtes.isLulus,
        status: updatedSesiSubtes.status,
        namaSubtes: sesiSubtes.subtes.namaSubtes,
      },
      nextSubtes: nextSesiSubtes
        ? {
            id: nextSesiSubtes.id,
            subtesId: nextSubtes!.id,
            namaSubtes: nextSubtes!.namaSubtes,
            durasiMenit: nextSubtes!.durasiMenit,
            mulaiAt: nextSesiSubtes.mulaiAt,
            deadlineAt: nextSesiSubtes.deadlineAt,
          }
        : null,
    };
  },

  /**
   * Ambil hasil akhir (total skor, peringkat, skor per subtes)
   */
  getResult: async ({ db = defaultDb, userId, sesiId }: { db?: DrizzleDatabase; userId: string; sesiId: string }) => {
    // Ambil sesi dengan user info
    const sesi = await db.query.tryoutSesi.findFirst({
      where: eq(tryoutSesi.id, sesiId),
      with: {
        user: {
          columns: {
            isPremium: true,
            premiumExpiresAt: true,
          },
        },
        tryout: {
          columns: {
            judul: true,
          },
        },
      },
    });

    if (!sesi) {
      throw new TryoutError("NOT_FOUND", "Sesi tidak ditemukan");
    }
    assertPemilikSesi(sesi.userId, userId);

    // Ambil semua sesi_subtes untuk hitung total skor
    const allSubtesScores = await db.query.tryoutSesiSubtes.findMany({
      where: eq(tryoutSesiSubtes.sesiId, sesiId),
    });

    const skala = await getSkalaTryout(db, sesi.tryoutId);
    const totalSkor = hitungTotalSkorSkala(allSubtesScores, skala);

    // Aturan peringkat ada di hitungPeringkat: hanya sesi berakhir yang ada jawabannya, satu per siswa.
    const { posisi, peserta } = await peringkatRepo.posisiSesi({ db, tryoutId: sesi.tryoutId, sesiId, skala });
    const ranking = posisi?.posisi ?? peserta.filter((item) => item.totalSkor > totalSkor).length + 1;

    // Ambil skor per subtes dengan relasi
    const subtesScores = await db.query.tryoutSesiSubtes.findMany({
      where: eq(tryoutSesiSubtes.sesiId, sesiId),
      with: {
        subtes: true,
      },
    });

    const skorPerSubtes = await Promise.all(
      subtesScores.map(async (ss) => {
        // Hitung statistik jawaban
        const jawaban = await db
          .select({
            isBenar: tryoutJawaban.isBenar,
            isDijawab: tryoutSesiSoal.isDijawab,
          })
          .from(tryoutJawaban)
          .innerJoin(tryoutSesiSoal, eq(tryoutJawaban.sesiSoalId, tryoutSesiSoal.id))
          .where(eq(tryoutSesiSoal.sesiSubtesId, ss.id));

        const benar = jawaban.filter((j) => j.isDijawab && j.isBenar).length;
        const salah = jawaban.filter((j) => j.isDijawab && !j.isBenar).length;
        const kosong = jawaban.filter((j) => !j.isDijawab).length;

        return {
          sesiSubtesId: ss.id,
          subtesId: ss.subtesId,
          namaSubtes: ss.subtes.namaSubtes,
          durasiMenit: ss.subtes.durasiMenit,
          skor: hitungSkorSkala(ss.skorSubtes ?? 0, skala.poinMaksimal.get(ss.subtesId) ?? 0),
          isLulus: ss.isLulus,
          benar,
          salah,
          kosong,
        };
      }),
    );

    // Cek akses pembahasan (premium, atau TO pilihan akses freemium)
    const premiumExpiresAt = sesi.user?.premiumExpiresAt;
    const aksesPembahasanPremium =
      Boolean(sesi.user?.isPremium) &&
      premiumExpiresAt !== null &&
      premiumExpiresAt !== undefined &&
      new Date() < premiumExpiresAt;

    const freemiumAccess = await freemiumRepo.getAccess({ db, userId: sesi.userId });
    const freemiumCredit = await freemiumRepo.getCreditSummary({ db, userId: sesi.userId });
    const freemiumSummary = await freemiumRepo.getSummary({ db, userId: sesi.userId });
    const aksesPembahasan = aksesPembahasanPremium || canViewFreemiumPembahasan(freemiumSummary, sesi.tryoutId);

    return {
      sesiId,
      tryoutId: sesi.tryoutId,
      judulTryout: sesi.tryout.judul,
      totalSkor,
      peringkat: ranking,
      posisi,
      aksesPembahasan,
      freemium: {
        paid: Boolean(freemiumAccess?.paidAt),
        hasUnusedCredit: freemiumCredit.hasUnusedCredit,
      },
      skorPerSubtes,
    };
  },

  /**
   * Ambil pembahasan soal (hanya untuk premium user)
   */
  getPembahasan: async ({
    db = defaultDb,
    soalId,
    userId,
  }: {
    db?: DrizzleDatabase;
    soalId: string;
    userId: string;
  }) => {
    // Cek apakah user premium
    const userData = await db.query.user.findFirst({
      where: eq(user.id, userId),
      columns: {
        isPremium: true,
        premiumExpiresAt: true,
      },
    });

    const premiumExpiresAt = userData?.premiumExpiresAt;
    const hasPremiumAccess =
      Boolean(userData?.isPremium) &&
      premiumExpiresAt !== null &&
      premiumExpiresAt !== undefined &&
      new Date() < premiumExpiresAt;

    if (!hasPremiumAccess) {
      const soalTryoutId = await freemiumRepo.getTryoutIdBySoal({ db, soalId });
      if (!soalTryoutId || !(await freemiumRepo.canViewPembahasan({ db, userId, tryoutId: soalTryoutId }))) {
        throw new TryoutError(
          "FORBIDDEN",
          "Pembahasan hanya tersedia untuk member premium atau TO pilihan akses freemium",
        );
      }
    }

    // Ambil soal dengan pembahasan
    const soal = await db.query.tryoutSoal.findFirst({
      where: eq(tryoutSoal.id, soalId),
      with: {
        pilihanJawaban: {
          orderBy: (pj) => [pj.label],
        },
      },
    });

    if (!soal) {
      throw new TryoutError("NOT_FOUND", "Soal tidak ditemukan");
    }

    return {
      soalId: soal.id,
      pertanyaan: soal.pertanyaan,
      gambarUrl: soal.gambarUrl,
      tipe: soal.tipe,
      poin: soal.poin,
      pilihan: soal.pilihanJawaban.map((p) => ({
        id: p.id,
        label: p.label,
        isi: p.isi,
        gambarUrl: p.gambarUrl,
        isBenar: p.isBenar,
      })),
      pembahasan: soal.pembahasan,
      pembahasanGambar: soal.pembahasanGambar,
    };
  },

  /**
   * Auto submit saat waktu habis
   */
  autoSubmitSubtest: async ({
    db = defaultDb,
    userId,
    sesiSubtesId,
  }: {
    db?: DrizzleDatabase;
    userId: string;
    sesiSubtesId: string;
  }) => {
    return tryoutRepo.submitSubtest({ db, userId, sesiSubtesId, isExpired: true });
  },

  /**
   * Ambil info sesi subtes (untuk timer, nama subtest, dll)
   */
  getSesiSubtesInfo: async ({
    db = defaultDb,
    userId,
    sesiSubtesId,
  }: {
    db?: DrizzleDatabase;
    userId: string;
    sesiSubtesId: string;
  }) => {
    const sesiSubtes = await db.query.tryoutSesiSubtes.findFirst({
      where: eq(tryoutSesiSubtes.id, sesiSubtesId),
      with: {
        subtes: {
          columns: {
            namaSubtes: true,
            jumlahSoal: true,
            durasiMenit: true,
          },
        },
        sesi: {
          columns: {
            id: true,
            tryoutId: true,
            userId: true,
          },
        },
      },
    });

    if (!sesiSubtes) {
      throw new TryoutError("NOT_FOUND", "Sesi subtes tidak ditemukan");
    }
    assertPemilikSesi(sesiSubtes.sesi.userId, userId);

    return {
      sesiSubtesId: sesiSubtes.id,
      sesiId: sesiSubtes.sesi.id,
      tryoutId: sesiSubtes.sesi.tryoutId,
      namaSubtes: sesiSubtes.subtes.namaSubtes,
      jumlahSoal: sesiSubtes.subtes.jumlahSoal,
      durasiMenit: sesiSubtes.subtes.durasiMenit,
      mulaiAt: sesiSubtes.mulaiAt,
      deadlineAt: sesiSubtes.deadlineAt,
      status: sesiSubtes.status,
    };
  },

  /**
   * Ambil riwayat sesi tryout user
   */
  getHistory: async ({ db = defaultDb, userId }: { db?: DrizzleDatabase; userId: string }) => {
    const history = await db.query.tryoutSesi.findMany({
      where: eq(tryoutSesi.userId, userId),
      orderBy: (ts) => [desc(ts.createdAt)],
      with: {
        tryout: {
          columns: {
            judul: true,
            deskripsi: true,
          },
        },
        sesiSubtes: {
          columns: {
            subtesId: true,
            skorSubtes: true,
          },
        },
      },
    });

    const tryoutIds = [...new Set(history.map((h) => h.tryoutId))];
    const skalaPerTryout = new Map(
      await Promise.all(
        tryoutIds.map(async (tryoutId) => {
          const skala = await getSkalaTryout(db, tryoutId);
          return [tryoutId, skala] as const;
        }),
      ),
    );

    return history.map((h) => {
      const totalSkor = hitungTotalSkorSkala(h.sesiSubtes, skalaPerTryout.get(h.tryoutId));
      return {
        id: h.id,
        tryoutId: h.tryoutId,
        judul: h.tryout.judul,
        status: h.status,
        totalSkor,
        mulaiAt: h.mulaiAt,
        selesaiAt: h.selesaiAt,
      };
    });
  },

  /**
   * Ambil daftar passing grade universitas dan program studi
   */
  getPassingGrade: async ({ db = defaultDb }: { db?: DrizzleDatabase }) => {
    return await db.query.universitas.findMany({
      orderBy: (univ) => [desc(univ.rankUniv)],
      with: {
        programStudi: true,
      },
    });
  },
};
