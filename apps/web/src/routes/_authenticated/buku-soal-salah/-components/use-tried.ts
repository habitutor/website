import { useCallback, useEffect, useState } from "react";
import { jakartaDay, parseTried, TRIED_KEY } from "./wrong-logic";

/** Soal yang hari ini sudah dicoba tapi masih salah, disimpan per perangkat dan otomatis kosong esok hari. */
export function useTriedToday() {
  const [tried, setTried] = useState<Set<string>>(new Set());

  useEffect(() => {
    setTried(parseTried(localStorage.getItem(TRIED_KEY), jakartaDay()));
  }, []);

  const markTried = useCallback((key: string) => {
    // Dibaca ulang dari penyimpanan supaya catatan kemarin tidak ikut terbawa kalau halaman dibuka lewat tengah malam.
    const today = jakartaDay();
    const next = new Set([...parseTried(localStorage.getItem(TRIED_KEY), today), key]);
    try {
      localStorage.setItem(TRIED_KEY, JSON.stringify({ day: today, keys: [...next] }));
    } catch {
      // Penyimpanan penuh atau diblokir: tetap jalan, hanya tidak diingat.
    }
    setTried(next);
  }, []);

  return { tried, markTried };
}
