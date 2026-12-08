import { TiptapRenderer } from "@/components/tiptap/renderer";
import type { Rich } from "./wrong-logic";

/** Soal bank tersimpan sebagai JSON Tiptap; soal try out dan pilihan jawaban sebagai teks biasa. */
export function RichContent({ value, image, alt }: { value: Rich; image?: string | null; alt: string }) {
  const text = "text" in value ? value.text : "";
  let doc: unknown = "doc" in value ? value.doc : null;
  if (!doc && text.trimStart().startsWith("{")) {
    try {
      const parsed = JSON.parse(text);
      if (parsed?.type === "doc") doc = parsed;
    } catch {
      // Teks biasa yang kebetulan diawali kurung kurawal.
    }
  }

  return (
    <div className="space-y-3 wrap-break-word">
      {doc ? (
        <TiptapRenderer content={doc} />
      ) : (
        text
          .split(/\n+/)
          .filter((line) => line.trim())
          .map((line, index) => (
            <p key={index} className="leading-relaxed whitespace-pre-wrap">
              {line}
            </p>
          ))
      )}
      {image && <img src={image} alt={alt} className="max-h-72 max-w-full rounded-sr-sm object-contain" />}
    </div>
  );
}
