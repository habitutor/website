import { ORPCError } from "@orpc/server";
import { type } from "arktype";
import { authed } from "../../../index";
import { recordStreakActivity } from "../../streak/service";
import { tryoutRepo } from "./repo";
import { toOrpcError } from "./logic";
import { freemiumRepo } from "./freemium-repo";
import { getPeluangSetting, getTarget, setTarget } from "./target";
import { susunPerkembangan } from "./progress-logic";
import { peringkatRepo } from "./peringkat-repo";
import { progressRepo } from "./progress-repo";

/**
 * Daftar tryout yang dipublish
 * GET /tryout
 */
const listPublishedTryouts = authed
  .route({
    path: "/tryout",
    method: "GET",
    tags: ["Student - Tryout"],
  })
  .handler(async () => {
    try {
      return await tryoutRepo.listPublishedTryouts({});
    } catch (error) {
      throw toOrpcError(error, "Gagal mengambil daftar tryout");
    }
  });

/**
 * Daftar subtes berdasarkan tryout
 * GET /tryout/{tryoutId}/subtes
 */
const listSubtesByTryout = authed
  .route({
    path: "/tryout/{tryoutId}/subtes",
    method: "GET",
    tags: ["Student - Tryout"],
  })
  .input(type({ tryoutId: "string" }))
  .handler(async ({ input }) => {
    try {
      return await tryoutRepo.listSubtesByTryout({ tryoutId: input.tryoutId });
    } catch (error) {
      throw toOrpcError(error, "Gagal mengambil daftar subtes");
    }
  });

/**
 * Mulai Tryout - buat sesi baru atau return existing
 * POST /tryout/{tryoutId}/start
 */
const startTryout = authed
  .route({
    path: "/tryout/{tryoutId}/start",
    method: "POST",
    tags: ["Student - Tryout"],
  })
  .input(
    type({
      tryoutId: "string",
    }),
  )
  .handler(async ({ input, context }) => {
    if (!context.session?.user?.id) {
      throw new ORPCError("UNAUTHORIZED", { message: "User tidak terautentikasi" });
    }

    try {
      await freemiumRepo.assertCanStartTryout({
        userId: context.session.user.id,
        tryoutId: input.tryoutId,
      });
      const result = await tryoutRepo.startTryout({
        userId: context.session.user.id,
        tryoutId: input.tryoutId,
      });

      return {
        sesiId: result.sesi.id,
        sesiSubtesId: result.sesiSubtes?.id,
        mulaiAt: result.sesi.mulaiAt,
      };
    } catch (error) {
      throw toOrpcError(error, "Gagal memulai tryout");
    }
  });

/**
 * Ambil soal berdasarkan sesi_subtes_id
 * GET /tryout/subtes/{sesiSubtesId}/questions
 */
const getQuestions = authed
  .route({
    path: "/tryout/subtes/{sesiSubtesId}/questions",
    method: "GET",
    tags: ["Student - Tryout"],
  })
  .input(
    type({
      sesiSubtesId: "string",
    }),
  )
  .handler(async ({ input, context }) => {
    try {
      const questions = await tryoutRepo.getQuestions({
        userId: context.session.user.id,
        sesiSubtesId: input.sesiSubtesId,
      });

      return {
        soal: questions,
        totalSoal: questions.length,
      };
    } catch (error) {
      throw toOrpcError(error, "Gagal mengambil soal");
    }
  });

/**
 * Submit jawaban per soal
 * POST /tryout/questions/submit-answer
 */
const submitAnswer = authed
  .route({
    path: "/tryout/questions/submit-answer",
    method: "POST",
    tags: ["Student - Tryout"],
  })
  .input(
    type({
      sesiId: "string",
      sesiSoalId: "string",
      "pilihanId?": "string | null",
      "pilihanIds?": "string[] | null",
      "isRagu?": "boolean",
    }),
  )
  .handler(async ({ input, context }) => {
    try {
      const result = await tryoutRepo.submitAnswer({
        userId: context.session.user.id,
        sesiId: input.sesiId,
        sesiSoalId: input.sesiSoalId,
        pilihanId: input.pilihanId || null,
        pilihanIds: input.pilihanIds ?? null,
        isRagu: input.isRagu || false,
      });

      if (!result) {
        throw new Error("Gagal membuat jawaban");
      }

      return {
        success: true,
        jawaban: {
          id: result.id,
          sesiSoalId: result.sesiSoalId,
        },
      };
    } catch (error) {
      throw toOrpcError(error, "Gagal submit jawaban");
    }
  });

/**
 * Submit subtes - hitung skor dan cek subtes berikutnya
 * POST /tryout/subtes/submit
 */
const submitSubtest = authed
  .route({
    path: "/tryout/subtes/submit",
    method: "POST",
    tags: ["Student - Tryout"],
  })
  .input(
    type({
      sesiSubtesId: "string",
    }),
  )
  .handler(async ({ input, context }) => {
    try {
      const result = await tryoutRepo.submitSubtest({
        userId: context.session.user.id,
        sesiSubtesId: input.sesiSubtesId,
      });

      if (!result.nextSubtes && !result.alreadyClosed) {
        await recordStreakActivity({ userId: context.session.user.id });
      }

      return {
        success: true,
        selesaiSubtes: result.currentSubtes,
        subtesBerikutnya: result.nextSubtes,
      };
    } catch (error) {
      throw toOrpcError(error, "Gagal submit subtes");
    }
  });

/**
 * Auto submit saat waktu habis
 * POST /tryout/subtes/auto-submit
 */
const autoSubmitSubtest = authed
  .route({
    path: "/tryout/subtes/auto-submit",
    method: "POST",
    tags: ["Student - Tryout"],
  })
  .input(
    type({
      sesiSubtesId: "string",
    }),
  )
  .handler(async ({ input, context }) => {
    try {
      const result = await tryoutRepo.autoSubmitSubtest({
        userId: context.session.user.id,
        sesiSubtesId: input.sesiSubtesId,
      });

      if (!result.nextSubtes && !result.alreadyClosed) {
        await recordStreakActivity({ userId: context.session.user.id });
      }

      return {
        success: true,
        selesaiSubtes: result.currentSubtes,
        subtesBerikutnya: result.nextSubtes,
      };
    } catch (error) {
      throw toOrpcError(error, "Gagal auto submit subtes");
    }
  });

/**
 * Ambil hasil akhir tryout
 * GET /tryout/{sesiId}/results
 */
const getResults = authed
  .route({
    path: "/tryout/{sesiId}/results",
    method: "GET",
    tags: ["Student - Tryout"],
  })
  .input(
    type({
      sesiId: "string",
    }),
  )
  .handler(async ({ input, context }) => {
    try {
      const result = await tryoutRepo.getResult({
        userId: context.session.user.id,
        sesiId: input.sesiId,
      });

      return result;
    } catch (error) {
      throw toOrpcError(error, "Gagal mengambil hasil");
    }
  });

/**
 * Ambil pembahasan soal (hanya untuk premium user)
 * GET /tryout/soal/{soalId}/pembahasan
 */
const getPembahasan = authed
  .route({
    path: "/tryout/soal/{soalId}/pembahasan",
    method: "GET",
    tags: ["Student - Tryout"],
  })
  .input(
    type({
      soalId: "string",
    }),
  )
  .handler(async ({ input, context }) => {
    if (!context.session?.user?.id) {
      throw new ORPCError("UNAUTHORIZED", { message: "User tidak terautentikasi" });
    }

    try {
      const result = await tryoutRepo.getPembahasan({
        soalId: input.soalId,
        userId: context.session.user.id,
      });

      return result;
    } catch (error) {
      throw toOrpcError(error, "Gagal mengambil pembahasan");
    }
  });

/**
 * Ambil info sesi subtes (timer, nama, status)
 * GET /tryout/sesi-subtes/{sesiSubtesId}/info
 */
const getSesiSubtesInfo = authed
  .route({
    path: "/tryout/sesi-subtes/{sesiSubtesId}/info",
    method: "GET",
    tags: ["Student - Tryout"],
  })
  .input(
    type({
      sesiSubtesId: "string",
    }),
  )
  .handler(async ({ input, context }) => {
    try {
      return await tryoutRepo.getSesiSubtesInfo({
        userId: context.session.user.id,
        sesiSubtesId: input.sesiSubtesId,
      });
    } catch (error) {
      throw toOrpcError(error, "Gagal mengambil info sesi subtes");
    }
  });

/**
 * Ambil riwayat tryout user
 * GET /tryout/history
 */
const getHistory = authed
  .route({
    path: "/tryout/history",
    method: "GET",
    tags: ["Student - Tryout"],
  })
  .handler(async ({ context }) => {
    if (!context.session?.user?.id) {
      throw new ORPCError("UNAUTHORIZED", { message: "User tidak terautentikasi" });
    }

    try {
      return await tryoutRepo.getHistory({
        userId: context.session.user.id,
      });
    } catch (error) {
      throw toOrpcError(error, "Gagal mengambil riwayat tryout");
    }
  });

/**
 * Perkembangan skor antar try out dan subtes terlemah milik siswa yang sedang masuk
 * GET /tryout/progress
 */
const getProgress = authed
  .route({
    path: "/tryout/progress",
    method: "GET",
    tags: ["Student - Tryout"],
  })
  .handler(async ({ context }) => {
    try {
      // userId hanya dari sesi login, tidak pernah dari input, supaya siswa tidak bisa melihat data siswa lain.
      const perkembangan = susunPerkembangan(await progressRepo.getSesiSelesai({ userId: context.session.user.id }));
      const terakhir = perkembangan.riwayat.at(-1);
      // Hanya try out terakhir yang dihitung peringkatnya, supaya biayanya tidak naik mengikuti jumlah try out.
      const peringkatTerakhir = terakhir
        ? (await peringkatRepo.posisiSesi({ tryoutId: terakhir.tryoutId, sesiId: terakhir.sesiId })).posisi
        : null;

      return { ...perkembangan, peringkatTerakhir };
    } catch (error) {
      throw toOrpcError(error, "Gagal mengambil perkembangan try out");
    }
  });

/**
 * Ambil daftar passing grade universitas dan program studi
 * GET /tryout/passing-grade
 */
const getPassingGrade = authed
  .route({
    path: "/tryout/passing-grade",
    method: "GET",
    tags: ["Student - Tryout"],
  })
  .handler(async () => {
    try {
      return await tryoutRepo.getPassingGrade({});
    } catch (error) {
      throw toOrpcError(error, "Gagal mengambil data passing grade");
    }
  });

/**
 * Status akses freemium milik user
 * GET /tryout/freemium/status
 */
const getFreemiumStatus = authed
  .route({
    path: "/tryout/freemium/status",
    method: "GET",
    tags: ["Student - Tryout"],
  })
  .input(type({ "tryoutId?": "string" }))
  .handler(async ({ input, context }) => {
    if (!context.session?.user?.id) {
      throw new ORPCError("UNAUTHORIZED", { message: "User tidak terautentikasi" });
    }

    try {
      return await freemiumRepo.getStatus({ userId: context.session.user.id, tryoutId: input.tryoutId });
    } catch (error) {
      throw toOrpcError(error, "Gagal mengambil status akses freemium");
    }
  });

/**
 * Simpan 3 foto bukti syarat; akses langsung terbuka tanpa menunggu admin
 * POST /tryout/freemium/complete-requirements
 */
const completeFreemiumRequirements = authed
  .route({
    path: "/tryout/freemium/complete-requirements",
    method: "POST",
    tags: ["Student - Tryout"],
  })
  .input(type({ proofs: "string[]" }))
  .handler(async ({ input, context }) => {
    if (!context.session?.user?.id) {
      throw new ORPCError("UNAUTHORIZED", { message: "User tidak terautentikasi" });
    }

    try {
      await freemiumRepo.completeRequirements({ userId: context.session.user.id, proofs: input.proofs });
      return { success: true };
    } catch (error) {
      throw toOrpcError(error, "Gagal menyimpan syarat freemium");
    }
  });

/**
 * Sistem lama: pakai jatah pembahasan pembelian Rp10.000 sebelum ada pilihan TO
 * POST /tryout/freemium/pembahasan
 */
const selectFreemiumPembahasan = authed
  .route({
    path: "/tryout/freemium/pembahasan",
    method: "POST",
    tags: ["Student - Tryout"],
  })
  .input(type({ tryoutId: "string" }))
  .handler(async ({ input, context }) => {
    if (!context.session?.user?.id) {
      throw new ORPCError("UNAUTHORIZED", { message: "User tidak terautentikasi" });
    }

    try {
      return await freemiumRepo.selectPembahasanTryout({
        userId: context.session.user.id,
        tryoutId: input.tryoutId,
      });
    } catch (error) {
      throw toOrpcError(error, "Gagal memilih TO pembahasan");
    }
  });

/**
 * Pakai satu jatah TO (paket dulu, lalu gratis) untuk TO ini
 * POST /tryout/freemium/select
 */
const selectFreemiumTryout = authed
  .route({
    path: "/tryout/freemium/select",
    method: "POST",
    tags: ["Student - Tryout"],
  })
  .input(type({ tryoutId: "string" }))
  .handler(async ({ input, context }) => {
    if (!context.session?.user?.id) {
      throw new ORPCError("UNAUTHORIZED", { message: "User tidak terautentikasi" });
    }

    try {
      return await freemiumRepo.selectTryout({ userId: context.session.user.id, tryoutId: input.tryoutId });
    } catch (error) {
      throw toOrpcError(error, "Gagal memilih TO");
    }
  });

/**
 * Lepas TO pilihan yang belum pernah dimulai supaya jatahnya bisa dipakai TO lain
 * POST /tryout/freemium/unselect
 */
const unselectFreemiumTryout = authed
  .route({
    path: "/tryout/freemium/unselect",
    method: "POST",
    tags: ["Student - Tryout"],
  })
  .input(type({ tryoutId: "string" }))
  .handler(async ({ input, context }) => {
    if (!context.session?.user?.id) {
      throw new ORPCError("UNAUTHORIZED", { message: "User tidak terautentikasi" });
    }

    try {
      return await freemiumRepo.unselectTryout({ userId: context.session.user.id, tryoutId: input.tryoutId });
    } catch (error) {
      throw toOrpcError(error, "Gagal mengganti TO");
    }
  });

export const studentTryoutRouter = {
  list: listPublishedTryouts,
  listSubtes: listSubtesByTryout,
  start: startTryout,
  questions: getQuestions,
  sesiSubtesInfo: getSesiSubtesInfo,
  answer: {
    submit: submitAnswer,
  },
  subtes: {
    submit: submitSubtest,
    autoSubmit: autoSubmitSubtest,
  },
  results: getResults,
  pembahasan: getPembahasan,
  history: getHistory,
  progress: getProgress,
  freemium: {
    status: getFreemiumStatus,
    completeRequirements: completeFreemiumRequirements,
    select: selectFreemiumTryout,
    unselect: unselectFreemiumTryout,
    selectPembahasan: selectFreemiumPembahasan,
  },
  passingGrade: getPassingGrade,
  target: {
    get: getTarget,
    set: setTarget,
    peluang: getPeluangSetting,
  },
};
