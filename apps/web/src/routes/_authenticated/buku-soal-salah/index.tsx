import { ArrowRightIcon, LockSimpleIcon } from "@phosphor-icons/react";
import { isAdminRole } from "@habitutor/shared/auth-domain";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/lib/auth-client";
import { createMeta } from "@/lib/seo-utils";
import { cn } from "@/lib/utils";
import { orpc } from "@/utils/orpc";
import { RetrySession } from "./-components/retry-session";
import { SourceTag } from "./-components/source-tag";
import { useMastered } from "./-components/use-mastered";
import {
  filterItems,
  previewText,
  SOURCES,
  sourceCounts,
  subtestsOf,
  type WrongSource,
} from "./-components/wrong-logic";

type Search = { source?: WrongSource };

export const Route = createFileRoute("/_authenticated/buku-soal-salah/")({
  head: () => ({
    meta: createMeta({
      title: "Buku Soal Salahku",
      description: "Kumpulan soal yang pernah kamu jawab salah untuk dikerjakan ulang.",
      noIndex: true,
    }),
  }),
  validateSearch: (search: Record<string, unknown>): Search => ({
    source: SOURCES.some((s) => s.value === search.source) ? (search.source as WrongSource) : undefined,
  }),
  component: BukuSoalSalahPage,
});

const PAGE_SIZE = 20;

function BukuSoalSalahPage() {
  const session = authClient.useSession();
  const canOpen = Boolean(session.data?.user?.isPremium) || isAdminRole(session.data?.user?.role);

  return (
    <div className="space-y-6">
      <Header />
      {session.isPending ? (
        <Skeleton className="h-64 w-full rounded-sr-xl" />
      ) : canOpen ? (
        <WrongList />
      ) : (
        <LockedPanel />
      )}
    </div>
  );
}

function Header() {
  return (
    <div className="relative overflow-hidden rounded-sr-xl sr-card-blue px-5 pt-6 pb-32 sm:px-8 sm:py-9 sm:pr-64">
      <div className="pointer-events-none absolute -top-24 -right-20 size-72 rounded-full bg-white/8" />
      <h1 className="relative text-[26px] leading-tight font-extrabold text-white sm:text-3xl">Buku Soal Salahku</h1>
      <p className="relative mt-2.5 max-w-lg text-sm leading-relaxed text-white/95 sm:text-base">
        Soal yang pernah kamu jawab salah terkumpul di sini. Kerjakan ulang sampai benar, lengkap dengan pembahasannya.
      </p>
      <img
        src="/avatar/tryout-avatar.webp"
        alt=""
        className="pointer-events-none absolute right-1/2 bottom-0 w-36 translate-x-1/2 select-none sm:right-8 sm:w-48 sm:translate-x-0"
      />
    </div>
  );
}

function LockedPanel() {
  const summary = useQuery(orpc.wrongAnswers.summary.queryOptions({ retry: false, meta: { silentError: true } }));
  const { mastered } = useMastered();
  const total = summary.data?.keys.filter((key) => !mastered.has(key)).length;

  return (
    <div className="rounded-sr-lg border border-sr-line bg-white p-6 text-center shadow-sr-1">
      <LockSimpleIcon weight="duotone" className="mx-auto size-10 text-sr-blue-600" />
      {total ? (
        <>
          <p className="mt-3 text-sr-muted">Kamu punya</p>
          <p className="text-4xl font-extrabold text-sr-blue-700 tabular-nums">{total} soal</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-sr-muted">
            yang dijawab salah di try out, latihan, dan Brain Gym. Ulangi sampai paham, lengkap dengan pembahasannya.
          </p>
        </>
      ) : (
        <p className="mx-auto mt-3 max-w-md text-sr-muted">
          Soal yang kamu jawab salah akan terkumpul di sini untuk dikerjakan ulang, lengkap dengan pembahasannya.
        </p>
      )}
      <Link
        to="/premium"
        className="mt-5 inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border-b-4 border-sr-blue-800 bg-sr-blue-500 px-6 font-extrabold text-white active:translate-y-0.5 active:border-b-2"
      >
        Buka dengan Premium <ArrowRightIcon weight="bold" />
      </Link>
    </div>
  );
}

function WrongList() {
  const search = Route.useSearch();
  const items = useQuery(orpc.wrongAnswers.list.queryOptions());
  const { mastered, master, reopen } = useMastered();
  const [source, setSource] = useState<WrongSource | "all">(search.source ?? "all");
  const [subtest, setSubtest] = useState("all");
  const [tab, setTab] = useState<"todo" | "done">("todo");
  const [shown, setShown] = useState(PAGE_SIZE);
  const [session, setSession] = useState<string[] | null>(null);

  const all = useMemo(() => items.data ?? [], [items.data]);
  const rows = useMemo(
    () => filterItems(all, { source, subtest, mastered, tab }),
    [all, source, subtest, mastered, tab],
  );
  const counts = sourceCounts(all, mastered);
  const subtests = subtestsOf(all);

  if (items.isPending) return <Skeleton className="h-96 w-full rounded-sr-xl" />;
  if (items.isError)
    return <p className="text-sm text-rose-600">Buku Soal Salahku belum bisa dimuat. Coba muat ulang halaman.</p>;

  if (session)
    return (
      <RetrySession
        items={session.map((key) => all.find((item) => item.key === key)!).filter(Boolean)}
        onMastered={master}
        onExit={() => setSession(null)}
      />
    );

  if (!all.length)
    return (
      <Empty
        title="Belum ada soal yang salah"
        text="Kerjakan try out, latihan kelas, atau Brain Gym. Soal yang kamu jawab salah otomatis masuk ke sini."
      />
    );

  return (
    <div className="space-y-4">
      <p className="text-sm font-bold text-sr-muted">
        {counts.all} belum dikuasai · {all.length - counts.all} sudah dikuasai
      </p>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Sumber soal">
        {[{ value: "all" as const, label: "Semua" }, ...SOURCES].map((s) => (
          <button
            key={s.value}
            type="button"
            aria-pressed={source === s.value}
            onClick={() => {
              setSource(s.value);
              setShown(PAGE_SIZE);
            }}
            className={cn(
              "shrink-0 cursor-pointer rounded-full border-2 px-3.5 py-1.5 text-sm font-bold whitespace-nowrap",
              source === s.value
                ? "border-sr-blue-500 bg-sr-blue-500 text-white"
                : "border-sr-line bg-white text-sr-ink-2",
            )}
          >
            {s.label} <span className="tabular-nums opacity-80">{counts[s.value]}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl bg-sr-blue-50 p-1" role="tablist">
          {(["todo", "done"] as const).map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              onClick={() => setTab(value)}
              className={cn(
                "cursor-pointer rounded-xl px-3.5 py-2 text-sm font-extrabold",
                tab === value ? "bg-white text-sr-blue-700 shadow-sr-1" : "text-sr-ink-2",
              )}
            >
              {value === "todo" ? "Belum dikuasai" : "Sudah dikuasai"}
            </button>
          ))}
        </div>
        {subtests.length > 0 && (
          <select
            aria-label="Subtes"
            value={subtest}
            onChange={(event) => setSubtest(event.target.value)}
            className="rounded-xl border-2 border-sr-line bg-white px-3 py-2 text-sm font-bold text-sr-ink-2"
          >
            <option value="all">Semua subtes</option>
            {subtests.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        )}
      </div>

      {tab === "todo" && rows.length > 0 && (
        <button
          type="button"
          onClick={() => setSession(rows.map((row) => row.key))}
          className="flex min-h-12 w-full cursor-pointer items-center justify-center rounded-2xl border-b-4 border-sr-blue-800 bg-sr-blue-500 font-extrabold text-white active:translate-y-0.5 active:border-b-2"
        >
          Ulangi {rows.length} soal berurutan
        </button>
      )}

      {rows.length === 0 ? (
        tab === "todo" ? (
          <Empty
            title="Semua soal di sini sudah kamu kuasai"
            text="Mantap! Soal salah dari latihan berikutnya akan muncul lagi di sini."
          />
        ) : (
          <Empty title="Belum ada soal yang dikuasai" text="Kerjakan ulang soal yang salah sampai benar." />
        )
      ) : (
        <ul className="space-y-3">
          {rows.slice(0, shown).map((row) => {
            const chosen = row.options.find((option) => option.id === row.chosenId)?.label;
            return (
              <li key={row.key} className="rounded-sr-lg border border-sr-line bg-white p-4 shadow-sr-1">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-sr-muted">
                  <SourceTag source={row.source} />
                  <span>
                    {row.sourceName}
                    {row.subtest && row.source !== "kelas" ? ` · ${row.subtest}` : ""}
                    {" · "}
                    {new Date(row.answeredAt).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}
                  </span>
                </div>
                <p className="my-2.5 line-clamp-2 leading-relaxed font-semibold text-sr-ink">
                  {previewText(row.question)}
                </p>
                <div className="flex items-center justify-between gap-3">
                  {tab === "todo" ? (
                    <>
                      <span className="text-sm font-bold text-rose-600">{chosen ? `Jawabanmu: ${chosen}` : ""}</span>
                      <button
                        type="button"
                        onClick={() => setSession([row.key])}
                        className="cursor-pointer rounded-2xl border-b-4 border-sr-blue-800 bg-sr-blue-500 px-4 py-2 text-sm font-extrabold text-white active:translate-y-0.5 active:border-b-2"
                      >
                        Kerjakan ulang
                      </button>
                    </>
                  ) : (
                    <>
                      <span className="text-sm font-bold text-sr-live">Sudah dikuasai</span>
                      <button
                        type="button"
                        onClick={() => reopen(row.key)}
                        className="cursor-pointer rounded-2xl border-2 border-b-4 border-sr-line bg-white px-4 py-2 text-sm font-extrabold text-sr-blue-700"
                      >
                        Ulangi lagi
                      </button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {rows.length > shown && (
        <button
          type="button"
          onClick={() => setShown(shown + PAGE_SIZE)}
          className="mx-auto block cursor-pointer rounded-full bg-sr-blue-50 px-5 py-2 text-sm font-bold text-sr-blue-700"
        >
          Tampilkan lebih banyak
        </button>
      )}
    </div>
  );
}

function Empty({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-sr-lg border border-sr-line bg-white p-6 text-center shadow-sr-1">
      <p className="font-extrabold text-sr-ink">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-sr-muted">{text}</p>
    </div>
  );
}
