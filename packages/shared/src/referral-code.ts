/** Huruf tanpa karakter yang mirip (0/O, 1/I/L) supaya kode mudah diketik dari screenshot. */
const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const FRIENDLY_CODE_LENGTH = 8;
export const LEGACY_CODE_LENGTH = 11;

export function generateFriendlyCode(
  random: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n)),
) {
  return Array.from(random(FRIENDLY_CODE_LENGTH))
    .map((byte) => CODE_CHARS[byte % CODE_CHARS.length])
    .join("");
}

export const CUSTOM_CODE_MIN_LENGTH = 4;
/** Harus di bawah LEGACY_CODE_LENGTH: kode 11 karakter diperlakukan peka huruf besar/kecil. */
export const CUSTOM_CODE_MAX_LENGTH = 10;

/** Awalan "resmi" supaya kode siswa tidak dikira promo Habitutor, plus kata kasar. */
const BLOCKED_WORDS = [
  "HABIT",
  "ADMIN",
  "PROMO",
  "OFFICIAL",
  "ANJING",
  "ANJIR",
  "BANGSAT",
  "BAJINGAN",
  "KONTOL",
  "MEMEK",
  "NGENTOT",
  "PEPEK",
  "JEMBUT",
  "GOBLOK",
  "TOLOL",
  "PANTEK",
  "FUCK",
  "SHIT",
  "BITCH",
  "PORN",
];

export type CustomCodeCheck = { ok: true; code: string } | { ok: false; message: string };

/** Aturan kode pilihan siswa. Dipakai server dan form, supaya pesan yang muncul sama. */
export function checkCustomCode(raw: string): CustomCodeCheck {
  const code = raw.trim().toUpperCase();
  if (code.length < CUSTOM_CODE_MIN_LENGTH || code.length > CUSTOM_CODE_MAX_LENGTH) {
    return { ok: false, message: `Kode harus ${CUSTOM_CODE_MIN_LENGTH} sampai ${CUSTOM_CODE_MAX_LENGTH} karakter.` };
  }
  if (!/^[A-Z0-9]+$/.test(code)) return { ok: false, message: "Kode hanya boleh huruf dan angka, tanpa spasi." };
  if (BLOCKED_WORDS.some((word) => code.includes(word))) {
    return { ok: false, message: "Kode itu tidak bisa dipakai. Coba yang lain." };
  }
  return { ok: true, code };
}
