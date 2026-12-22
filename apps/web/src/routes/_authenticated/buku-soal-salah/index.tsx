import { ArrowRightIcon, CaretDownIcon, LockSimpleIcon } from "@phosphor-icons/react";
import { isAdminRole } from "@habitutor/shared/auth-domain";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/lib/auth-client";
import { createMeta } from "@/lib/seo-utils";
import { cn } from "@/lib/utils";
import { orpc } from "@/utils/orpc";
import { RetrySession } from "./-components/retry-session";
import { SourceTag } from "./-components/source-tag";
import { useMastered } from "./-components/use-mastered";
import { useTriedToday } from "./-components/use-tried";
import {
  filterItems,
  isMastered,
  practiceOrder,
  previewText,
  SET_SIZE,
  SOURCES,
  sourceCounts,
  subtestsOf,
  weakestSubtest,
  answerIds,
  type WrongSource,
} from "./-components/wrong-logic";

/** `latihan` dipakai tombol di dashboard untuk langsung membuka satu set latihan. */
type Search = { source?: WrongSource; latihan?: boolean };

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
    latihan: search.latihan === true || search.latihan === "true" ? true : undefined,
  }),
  component: BukuSoalSalahPage,
});

const PAGE_SIZE = 20;

function BukuSoalSalahPage() {
  const session = authClient.useSession();
  const canOpen = Boolean(session.data?.user?.isPremium) || isAdminRole(session.data?.user?.role);

  // Header tidak ikut tampil saat mengerjakan ulang, jadi WrongList yang memasangnya sendiri.
  if (!session.isPending && canOpen) return <WrongList />;

  return (
    <div className="space-y-6">
      <Header />
      {session.isPending ? <Skeleton className="h-64 w-full rounded-sr-xl" /> : <LockedPanel />}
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
        src="/avatar/subtest/pu.webp"
        alt=""
        className="pointer-events-none absolute right-1/2 bottom-0 h-32 w-auto translate-x-1/2 select-none sm:right-8 sm:h-40 sm:translate-x-0"
      />
    </div>
  );
}

function LockedPanel() {
  const summary = useQuery(orpc.wrongAnswers.summary.queryOptions({ retry: false, meta: { silentError: true } }));
  const { mastered } = useMastered();
  const total = summary.data?.items.filter((item) => !isMastered(item, mastered)).length;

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
  const navigate = Route.useNavigate();
  const items = useQuery(orpc.wrongAnswers.list.queryOptions());
  const { mastered, master, reopen, prune } = useMastered();
  const { tried, markTried } = useTriedToday();
  // Tanda dikuasai dan dicoba dibaca dari perangkat setelah tampil; latihan dari dashboard menunggu keduanya.
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const [fromDashboard, setFromDashboard] = useState(false);
  const [source, setSource] = useState<WrongSource | "all">(search.source ?? "all");
  const [subtest, setSubtest] = useState("all");
  const [tab, setTab] = useState<"todo" | "done">("todo");
  const [shown, setShown] = useState(PAGE_SIZE);
  const [session, setSessionState] = useState<string[] | null>(null);
  const setSession = (keys: string[] | null) => {
    setSessionState(keys);
    window.scrollTo({ top: 0 });
  };
  const practice = (keys: string[]) => setSession(practiceOrder(keys, tried));

  useEffect(() => {
    if (!search.latihan || !hydrated || !items.data) return;
    const todo = filterItems(items.data, { source: "all", subtest: "all", mastered, tab: "todo" });
    if (todo.length) {
      setSessionState(
        practiceOrder(
          todo.map((row) => row.key),
          tried,
        ),
      );
      setFromDashboard(true);
    }
    void navigate({ search: (current) => ({ ...current, latihan: undefined }), replace: true });
  }, [search.latihan, hydrated, items.data, mastered, tried, navigate]);

  const all = useMemo(() => items.data ?? [], [items.data]);
  useEffect(() => {
    if (items.data) prune(items.data);
  }, [items.data, prune]);
  const rows = useMemo(
    () => filterItems(all, { source, subtest, mastered, tab }),
    [all, source, subtest, mastered, tab],
  );
  const counts = sourceCounts(all, mastered);
  const subtests = subtestsOf(all);
  const weakest = weakestSubtest(all, mastered);

  if (items.isPending || items.isError)
    return (
      <div className="space-y-6">
        <Header />
        {items.isPending ? (
          <Skeleton className="h-96 w-full rounded-sr-xl" />
        ) : (
          <p className="text-sm text-rose-600">Buku Soal Salahku belum bisa dimuat. Coba muat ulang halaman.</p>
        )}
      </div>
    );

  if (session)
    return (
      <RetrySession
        items={session.map((key) => all.find((item) => item.key === key)!).filter(Boolean)}
        onMastered={master}
        onMissed={(item) => markTried(item.key)}
        onExit={() => (fromDashboard ? void navigate({ to: "/dashboard" }) : setSession(null))}
        exitLabel={fromDashboard ? "Kembali ke dashboard" : undefined}
      />
    );

  if (!all.length)
    return (
      <div className="space-y-6">
        <Header />
        <Empty
          title="Belum ada soal yang salah"
          text="Kerjakan try out, latihan kelas, atau Brain Gym. Soal yang kamu jawab salah otomatis masuk ke sini."
        />
      </div>
    );

  const tabs = [
    { value: "todo" as const, label: "Belum dikuasai", count: counts.all },
    { value: "done" as const, label: "Sudah dikuasai", count: all.length - counts.all },
  ];

  return (
    <div className="space-y-6">
      <Header />
      <div className="space-y-4">
        <div className="space-y-3 rounded-sr-lg border border-sr-line bg-white p-3 shadow-sr-1 lg:flex lg:items-center lg:gap-3 lg:space-y-0">
          <div className="grid grid-cols-2 rounded-2xl bg-sr-blue-50 p-1 lg:min-w-80" role="tablist">
            {tabs.map((t) => (
              <button
                key={t.value}
                type="button"
                role="tab"
                aria-selected={tab === t.value}
                onClick={() => {
                  setTab(t.value);
                  setShown(PAGE_SIZE);
                }}
                className={cn(
                  "min-h-11 cursor-pointer rounded-xl px-2 text-sm font-extrabold whitespace-nowrap transition-colors",
                  tab === t.value ? "bg-white text-sr-blue-700 shadow-sr-1" : "text-sr-ink-2",
                )}
              >
                {t.label} <span className="tabular-nums opacity-70">{t.count}</span>
              </button>
            ))}
          </div>
          <div className="grid gap-2 min-[360px]:grid-cols-2 lg:ml-auto lg:flex">
            <FilterSelect
              label="Sumber soal"
              value={source}
              onChange={(value) => {
                setSource(value as WrongSource | "all");
                setShown(PAGE_SIZE);
              }}
              options={[{ value: "all", label: "Semua sumber" }, ...SOURCES]}
            />
            <FilterSelect
              label="Subtes"
              value={subtest}
              onChange={(value) => {
                setSubtest(value);
                setShown(PAGE_SIZE);
              }}
              options={[
                { value: "all", label: "Semua subtes" },
                ...subtests.map((name) => ({ value: name, label: name })),
              ]}
            />
          </div>
        </div>

        {tab === "todo" && rows.length > 0 && (
          <button
            type="button"
            onClick={() => practice(rows.map((row) => row.key))}
            className="flex min-h-12 w-full cursor-pointer items-center justify-center rounded-2xl border-b-4 border-sr-blue-800 bg-sr-blue-500 font-extrabold text-white active:translate-y-0.5 active:border-b-2"
          >
            Latihan {Math.min(rows.length, SET_SIZE)} soal
          </button>
        )}

        {tab === "todo" && source === "all" && subtest === "all" && weakest && (
          <div className="flex flex-col gap-3 rounded-sr-lg border border-sr-sun-200 bg-sr-sun-100 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-bold text-sr-ink-2">Kamu paling sering salah di</p>
              <p className="text-lg leading-tight font-extrabold text-sr-ink">{weakest.subtest}</p>
            </div>
            <button
              type="button"
              onClick={() => practice(weakest.keys)}
              className="min-h-11 shrink-0 cursor-pointer rounded-2xl border-b-4 border-sr-amber bg-sr-sun-500 px-4 text-sm font-extrabold text-sr-ink active:translate-y-0.5 active:border-b-2"
            >
              Latihan subtes ini
            </button>
          </div>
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
              const chosenIds = answerIds(row).chosen;
              const chosen = row.options
                .filter((option) => chosenIds.includes(option.id))
                .map((option) => option.label)
                .join(", ");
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
    </div>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="relative min-w-0 lg:w-48">
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-11 w-full cursor-pointer appearance-none truncate rounded-xl border-2 border-sr-line bg-white py-2 pr-8 pl-3 text-sm font-bold text-sr-ink-2 outline-none focus-visible:border-sr-blue-500"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <CaretDownIcon
        weight="bold"
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-sr-muted"
      />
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
