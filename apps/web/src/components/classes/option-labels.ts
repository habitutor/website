const TEXT_NODES = new Set(["doc", "paragraph", "text", "hardBreak"]);

type Node = { type?: string; text?: string; content?: Node[] };

/** Teks sebuah dokumen Tiptap, atau null kalau isinya lebih dari sekadar teks (gambar, daftar, dan sebagainya). */
function plainText(node: Node): string | null {
  if (!node.type || !TEXT_NODES.has(node.type)) return null;
  const parts = (node.content ?? []).map(plainText);
  return parts.includes(null) ? null : (node.text ?? "") + parts.join("");
}

function optionText(content: string) {
  if (!content.trimStart().startsWith("{")) return content;
  try {
    return plainText(JSON.parse(content));
  } catch {
    return null;
  }
}

// Pengisi kosong yang diketik admin karena editor mewajibkan isi. Tanda seperti + < > = sengaja tidak termasuk.
const FILLER = /^[.\-–—…_]*$/;

/**
 * Benar kalau tidak satu pun pilihan membawa informasi: isinya kosong, tanda pengisi ("."), atau huruf labelnya
 * sendiri ("A", "B.", "(C)"). Artinya teks pilihannya sudah ditulis di dalam soal.
 */
export function areLetterOnlyOptions(options: Array<{ code: string; content: string }>) {
  return (
    options.length > 0 &&
    options.every((option) => {
      const text = optionText(option.content)?.trim();
      if (text === undefined) return false;
      if (FILLER.test(text)) return true;
      const letter = text.match(/^\(?\s*([a-j])\s*[).:]?$/i)?.[1];
      return letter?.toUpperCase() === option.code.trim().toUpperCase();
    })
  );
}
