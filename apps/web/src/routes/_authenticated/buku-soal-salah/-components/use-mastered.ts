import { useCallback, useEffect, useState } from "react";
import { MASTERED_KEY, parseMastered } from "./wrong-logic";

/** Tanda "sudah dikuasai" per perangkat. Dibaca setelah tampil supaya hasil render server tetap sama. */
export function useMastered() {
  const [mastered, setMastered] = useState<Set<string>>(new Set());

  useEffect(() => {
    setMastered(parseMastered(localStorage.getItem(MASTERED_KEY)));
  }, []);

  const update = useCallback((change: (next: Set<string>) => void) => {
    setMastered((current) => {
      const next = new Set(current);
      change(next);
      try {
        localStorage.setItem(MASTERED_KEY, JSON.stringify([...next]));
      } catch {
        // Penyimpanan penuh atau diblokir: tetap jalan, hanya tidak diingat.
      }
      return next;
    });
  }, []);

  return {
    mastered,
    master: (key: string) => update((next) => next.add(key)),
    reopen: (key: string) => update((next) => next.delete(key)),
  };
}
