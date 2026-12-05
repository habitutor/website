import { lazy, Suspense, useMemo } from "react";
import { TiptapRenderer } from "@/components/tiptap/renderer";
import { splitVocab, timerFor } from "./study-logic";
import { StudyTimer } from "./study-timer";

const VocabDeck = lazy(() => import("./vocab-deck"));

/** Isi catatan. Materi Reading Habits dan Mabok Vocab dapat timer; daftar kosakata menjadi latihan kartu. */
export function StudyNote({ contentId, title, content }: { contentId: string; title: string; content: unknown }) {
  const timer = timerFor(title);
  const segments = useMemo(() => splitVocab(content), [content]);

  if (!segments.some((segment) => segment.type === "vocab"))
    return (
      <>
        {timer && <StudyTimer key={contentId} limit={timer.limit} />}
        <TiptapRenderer content={content} />
      </>
    );

  return (
    <>
      {timer && <StudyTimer key={contentId} limit={timer.limit} />}
      {segments.map((segment, index) => {
        const key = `${contentId}-${index}`;
        return segment.type === "content" ? (
          <TiptapRenderer key={key} content={segment.doc} />
        ) : (
          <Suspense key={key} fallback={<TiptapRenderer content={segment.doc} />}>
            <VocabDeck segment={segment} storageKey={`vocab:${key}`} />
          </Suspense>
        );
      })}
    </>
  );
}
