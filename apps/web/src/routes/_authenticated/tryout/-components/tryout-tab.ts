export const TRYOUT_TABS = ["daftar_tryout", "passing_grade", "hasil"] as const;
export type TryoutTab = (typeof TRYOUT_TABS)[number];
export const DEFAULT_TRYOUT_TAB: TryoutTab = "daftar_tryout";

export const isTryoutTab = (value: unknown): value is TryoutTab => TRYOUT_TABS.includes(value as TryoutTab);

/**
 * Tab disimpan di URL (?tab=hasil) supaya tombol kembali, refresh, dan tautan membuka tab yang sama.
 * Nilai yang tidak dikenal tidak menimbulkan error: halaman cukup membuka tab pertama.
 * Tab bawaan tidak ditulis ke URL, jadi /tryout tetap rapi.
 *
 * `tab: undefined` harus eksplisit: TanStack Router menggabungkan parameter URL route induk dengan hasil
 * fungsi ini, jadi kalau kuncinya tidak ditulis, nilai mentah dari URL (misalnya "ngawur") tetap terbawa.
 */
export function parseTryoutSearch(search: Record<string, unknown>): { tab?: TryoutTab } {
  return { tab: isTryoutTab(search.tab) && search.tab !== DEFAULT_TRYOUT_TAB ? search.tab : undefined };
}
