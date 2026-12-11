/** Teks yang tampil di kartu bagikan. Dipisah dari gambar canvas supaya bisa dites. */

export type StatContent = {
  lead: string;
  value: string;
  badge: string | null;
};

export type InviteContent = {
  headline: string;
  offer: string | null;
  code: string | null;
  link: string;
};

export type StreakKind = "belajar" | "braingym";

const SHARE_DOMAIN = "habitutor.id";

export function formatScore(score: number) {
  return Number.isInteger(score) ? String(score) : score.toFixed(1).replace(".", ",");
}

/** Kartu hasil Try Out hanya memuat skor total dan subtes terbaik, supaya isinya selalu enak dipamerkan. */
export function tryoutCardContent(result: {
  totalSkor: number;
  subtes: { namaSubtes: string; skor: number }[];
}): StatContent {
  const best = result.subtes.reduce<(typeof result.subtes)[number] | null>(
    (top, item) => (!top || item.skor > top.skor ? item : top),
    null,
  );
  return {
    lead: "Skor Try Out-ku",
    value: formatScore(result.totalSkor),
    badge: best ? `Jago di ${best.namaSubtes}: ${formatScore(best.skor)}` : null,
  };
}

export function streakCardContent(streak: number, kind: StreakKind): StatContent {
  return {
    lead: kind === "braingym" ? "Streak Brain Gym-ku" : "Streak belajarku",
    value: String(streak),
    badge: kind === "braingym" ? "hari Brain Gym beruntun" : "hari beruntun tanpa bolong",
  };
}

export function inviteContent(code: string | null | undefined, discountPercent: number): InviteContent {
  return {
    headline: "Belajar SNBT bareng aku di Habitutor!",
    offer: code ? `Coba juga, diskon ${discountPercent}% pakai kodeku` : null,
    code: code ?? null,
    link: code ? `${SHARE_DOMAIN}/r/${encodeURIComponent(code)}` : SHARE_DOMAIN,
  };
}

/** Memecah teks per kata agar muat; baris terakhir diberi elipsis kalau masih ada sisa kata. */
export function wrapText(measure: (text: string) => number, text: string, maxWidth: number, maxLines: number) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";

  for (let i = 0; i < words.length; i++) {
    const candidate = current ? `${current} ${words[i]}` : words[i]!;
    if (!current || measure(candidate) <= maxWidth) {
      current = candidate;
      continue;
    }
    lines.push(current);
    current = words[i]!;
    if (lines.length === maxLines) {
      current = "";
      break;
    }
  }
  if (current) lines.push(current);

  const shownWords = lines.join(" ").split(" ").length;
  if (shownWords < words.length && lines.length) {
    let last = lines[lines.length - 1]!;
    while (last.includes(" ") && measure(`${last}…`) > maxWidth) last = last.slice(0, last.lastIndexOf(" "));
    lines[lines.length - 1] = `${last}…`;
  }
  return lines;
}
