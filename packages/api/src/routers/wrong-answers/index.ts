import { db } from "@habitutor/db";
import { isAdminRole } from "@habitutor/shared/auth-domain";
import { ORPCError } from "@orpc/client";
import { authed } from "../../index";
import { type AnswerRow, pickWrong, type WrongSource } from "./logic";
import { answerRows, bankDetails, tryoutDetails } from "./repo";

type Session = { user: { id: string; isPremium?: boolean | null; role?: string | null } };
type Rich = { doc: unknown } | { text: string };

export type WrongItem = {
  key: string;
  source: WrongSource;
  sourceName: string;
  subtest: string | null;
  answeredAt: Date;
  question: Rich;
  image: string | null;
  discussion: Rich;
  discussionImage: string | null;
  options: { id: string; label: string; content: Rich; image: string | null }[];
  /** Soal pilihan ganda kompleks: jawabannya bisa lebih dari satu. */
  multiple: boolean;
  correctId: string;
  chosenId: string;
  correctIds: string[];
  chosenIds: string[];
};

const hasFullAccess = (session: Session) => Boolean(session.user.isPremium) || isAdminRole(session.user.role ?? "user");

/** Isi soal bank tersimpan sebagai JSON Tiptap atau teks biasa. */
function toDoc(json: unknown, text: string) {
  if (json && typeof json === "object") return json;
  if (text.trimStart().startsWith("{")) {
    try {
      const parsed = JSON.parse(text);
      if (parsed?.type === "doc") return parsed;
    } catch {
      // Teks biasa yang kebetulan diawali kurung kurawal.
    }
  }
  return { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text }] }] };
}

/** Kunci dan waktu jawaban salah terakhir tiap soal. Untuk kartu dashboard dan halaman siswa gratis. */
const summary = authed
  .route({ path: "/wrong-answers/summary", method: "GET", tags: ["Wrong Answers"] })
  .handler(async ({ context }) => {
    const wrong = pickWrong(await answerRows(db, context.session.user.id));
    return {
      locked: !hasFullAccess(context.session),
      items: wrong.map((row) => ({ key: row.key, answeredAt: row.answeredAt })),
    };
  });

/** Isi lengkap soal yang salah, termasuk kunci dan pembahasan. Khusus Premium. */
const list = authed
  .route({ path: "/wrong-answers", method: "GET", tags: ["Wrong Answers"] })
  .handler(async ({ context }) => {
    if (!hasFullAccess(context.session))
      throw new ORPCError("FORBIDDEN", { message: "Buku Soal Salahku khusus Premium" });

    const wrong = pickWrong(await answerRows(db, context.session.user.id));
    const bankIds = wrong.filter((r) => r.key.startsWith("q:")).map((r) => Number(r.key.slice(2)));
    const tryoutIds = wrong.filter((r) => r.key.startsWith("t:")).map((r) => r.key.slice(2));
    const [bank, tryout] = await Promise.all([bankDetails(db, bankIds), tryoutDetails(db, tryoutIds)]);

    const build = (row: AnswerRow): WrongItem | null => {
      const base = {
        key: row.key,
        source: row.source,
        sourceName: row.sourceName,
        subtest: row.subtest,
        answeredAt: row.answeredAt,
      };
      if (row.key.startsWith("t:")) {
        const soal = tryout.questions.find((q) => q.id === row.key.slice(2));
        const options = tryout.options.filter((o) => o.soalId === row.key.slice(2));
        const correctIds = options.filter((o) => o.isBenar).map((o) => o.id);
        if (!soal || !correctIds.length) return null;
        const chosenIds = (row.chosenId ?? "").split(",").filter(Boolean);
        return {
          ...base,
          question: { text: soal.pertanyaan },
          image: soal.gambarUrl,
          discussion: { text: soal.pembahasan ?? "" },
          discussionImage: soal.pembahasanGambar,
          options: options.map((o) => ({ id: o.id, label: o.label, content: { text: o.isi }, image: o.gambarUrl })),
          multiple: soal.tipe === "multiple",
          correctId: correctIds[0]!,
          chosenId: chosenIds[0] ?? "",
          correctIds,
          chosenIds,
        };
      }
      const id = Number(row.key.slice(2));
      const question = bank.questions.find((q) => q.id === id);
      const options = bank.options.filter((o) => o.questionId === id);
      const correct = options.find((o) => o.isCorrect);
      if (!question || !correct) return null;
      return {
        ...base,
        question: { doc: toDoc(question.contentJson, question.content) },
        image: null,
        discussion: { doc: toDoc(question.discussionJson, question.discussion) },
        discussionImage: null,
        options: options.map((o) => ({ id: String(o.id), label: o.code, content: { text: o.content }, image: null })),
        multiple: false,
        correctId: String(correct.id),
        chosenId: row.chosenId ?? "",
        correctIds: [String(correct.id)],
        chosenIds: row.chosenId ? [row.chosenId] : [],
      };
    };

    return wrong.map(build).filter((item): item is WrongItem => item !== null);
  });

export const wrongAnswersRouter = { summary, list };
