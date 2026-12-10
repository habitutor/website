import { useCallback, useEffect, useState } from "react";
import { answeredAtMs, MASTERED_KEY, type Mastered, parseMastered, pruneMastered } from "./wrong-logic";

type Stamped = { key: string; answeredAt: Date | string };

/** Tanda "sudah dikuasai" per perangkat. Dibaca setelah tampil supaya hasil render server tetap sama. */
export function useMastered() {
  const [mastered, setMastered] = useState<Mastered>(new Map());

  useEffect(() => {
    setMastered(parseMastered(localStorage.getItem(MASTERED_KEY)));
  }, []);

  const update = useCallback((change: (current: Mastered) => Mastered) => {
    setMastered((current) => {
      const next = change(current);
      try {
        localStorage.setItem(MASTERED_KEY, JSON.stringify(Object.fromEntries(next)));
      } catch {
        // Penyimpanan penuh atau diblokir: tetap jalan, hanya tidak diingat.
      }
      return next;
    });
  }, []);

  return {
    mastered,
    master: useCallback(
      (item: Stamped) => update((current) => new Map(current).set(item.key, answeredAtMs(item))),
      [update],
    ),
    reopen: useCallback(
      (key: string) =>
        update((current) => {
          const next = new Map(current);
          next.delete(key);
          return next;
        }),
      [update],
    ),
    /** Dipanggil setelah daftar soal dimuat, untuk membersihkan tanda yang sudah tidak berlaku. */
    prune: useCallback(
      (items: Stamped[]) =>
        update((current) => {
          const next = pruneMastered(current, items);
          return next.size === current.size ? current : next;
        }),
      [update],
    ),
  };
}
