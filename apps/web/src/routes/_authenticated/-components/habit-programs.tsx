import { BookOpenTextIcon, type Icon, LeafIcon, LockSimpleIcon, TextAaIcon } from "@phosphor-icons/react";
import { Link, useRouteContext } from "@tanstack/react-router";

const PROGRAMS: { title: string; shortName: string; icon: Icon; premium: boolean }[] = [
  { title: "Reading Habits", shortName: "LBI", icon: BookOpenTextIcon, premium: true },
  { title: "Mabok Vocab", shortName: "LBing", icon: TextAaIcon, premium: true },
  { title: "Anti Burnout", shortName: "HAB", icon: LeafIcon, premium: false },
];

/** Jalan masuk ke program habit yang isinya ada di kelas. Tidak bergantung pada API habit. */
export function HabitPrograms() {
  const { session } = useRouteContext({ from: "/_authenticated" });
  const isPremium = Boolean(session?.user.isPremium);

  return (
    <nav aria-label="Program habit" className="space-y-2">
      <p className="font-extrabold text-sr-ink">Program habit lainnya</p>
      <ul className="grid grid-cols-3 gap-2 md:gap-4">
        {PROGRAMS.map((program) => {
          const locked = program.premium && !isPremium;
          return (
            <li key={program.title} className="min-w-0">
              <Link
                to="/classes/$shortName"
                params={{ shortName: program.shortName }}
                className="flex h-full flex-col items-center gap-1 rounded-sr-lg border border-sr-line bg-white p-3 text-center shadow-sr-1 transition-colors outline-none hover:bg-sr-blue-50 focus-visible:ring-4 focus-visible:ring-sr-blue-200 sm:flex-row sm:gap-3 sm:text-left"
              >
                <program.icon weight="duotone" className="size-7 shrink-0 text-sr-blue-600" />
                <span className="min-w-0">
                  <span className="block text-sm leading-snug font-bold text-sr-ink">{program.title}</span>
                  {locked && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-sr-amber-700">
                      <LockSimpleIcon weight="fill" className="size-3" /> Premium
                    </span>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
