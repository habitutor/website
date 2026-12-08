import { orpc } from "@/utils/orpc";

/**
 * Dipakai kartu habit dan "Progres belajar". Web bisa tayang lebih dulu daripada API, jadi gagalnya diam.
 * Diambil ulang setiap dashboard dibuka (supaya centangnya baru), tapi tidak setiap kali pindah tab.
 */
export const habitTodayOptions = () =>
  orpc.habit.today.queryOptions({
    retry: false,
    refetchOnMount: "always",
    refetchOnWindowFocus: false,
    meta: { silentError: true },
  });
