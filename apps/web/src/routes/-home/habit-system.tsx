import { BookOpenTextIcon, BrainIcon, FireIcon, type Icon, LeafIcon, TextAaIcon } from "@phosphor-icons/react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { TiltCard } from "./motion-bits";

const EASE = [0.2, 0.7, 0.2, 1] as const;

// Warna ikon mengikuti nada kartu fitur lain di landing page.
const HABITS: { icon: Icon; title: string; detail: string; tint: string }[] = [
  {
    icon: FireIcon,
    title: "Streak harian",
    detail: "Naik sekali sehari. Ada pelindung streak untuk hari kamu berhalangan.",
    tint: "bg-sr-orange-100 text-sr-orange-700",
  },
  {
    icon: BrainIcon,
    title: "Brain Gym",
    detail: "Latihan singkat 5 soal, maksimal 10 menit.",
    tint: "bg-sr-sun-100 text-sr-amber-700",
  },
  {
    icon: BookOpenTextIcon,
    title: "Reading Habits",
    detail: "Baca artikel ditemani stopwatch. Untuk Premium.",
    tint: "bg-sr-blue-100 text-sr-blue-700",
  },
  {
    icon: TextAaIcon,
    title: "Mabok Vocab",
    detail: "Teks bahasa Inggris, timer, dan kartu kosakata. Untuk Premium.",
    tint: "bg-sr-blue-100 text-sr-blue-700",
  },
  {
    icon: LeafIcon,
    title: "Habit Anti Burnout",
    detail: "Kelas buat jaga ritme belajar. Buka ini sebelum belajar.",
    tint: "bg-green-100 text-sr-live",
  },
];

export function HabitSystem({ className }: { className?: string }) {
  return (
    <motion.div
      className={cn("h-full", className)}
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, ease: EASE }}
    >
      <TiltCard
        maxTilt={2}
        whileHover={{ y: -4 }}
        className="group overflow-hidden rounded-sr-lg border border-white bg-linear-to-br from-white via-sr-blue-50 to-sr-blue-100 p-5 shadow-sr-1 transition-shadow duration-500 hover:shadow-sr-3 md:p-8"
      >
        <div className="pointer-events-none absolute -right-16 -bottom-16 size-64 animate-sr-drift rounded-full bg-sr-blue-200/70 blur-2xl transition-transform duration-700 group-hover:scale-125" />

        <div className="relative z-10 space-y-3 text-center md:text-left">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sr-blue-500 px-3 py-1 text-xs font-semibold text-white shadow-sr-2 transition-transform duration-300 group-hover:-translate-y-0.5">
            <FireIcon weight="fill" className="size-3.5 transition-transform duration-500 group-hover:rotate-12" />
            Satu sistem habit
          </span>
          <h3 className="text-xl font-bold text-sr-ink md:text-3xl">
            Sistem <span className="text-sr-blue-600">Habit</span> Habitutor
          </h3>
          <p className="mx-auto max-w-2xl text-sm leading-relaxed text-sr-ink-2 md:mx-0 md:text-lg">
            Mulai dari 3 menit sehari. Tiap hari ada misi yang jelas, jadi kebiasaan belajarmu kebentuk pelan-pelan.
          </p>
        </div>

        <motion.ul
          className="relative z-10 mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5"
          initial="hidden"
          whileInView="shown"
          viewport={{ once: true, margin: "-60px" }}
          variants={{ shown: { transition: { staggerChildren: 0.08, delayChildren: 0.15 } } }}
        >
          {HABITS.map((habit) => (
            <motion.li
              key={habit.title}
              variants={{ hidden: { opacity: 0, y: 16 }, shown: { opacity: 1, y: 0 } }}
              transition={{ duration: 0.45, ease: EASE }}
              className="flex gap-3 rounded-sr-md border border-sr-line bg-white/90 p-4 shadow-sr-1 lg:flex-col"
            >
              <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full", habit.tint)}>
                <habit.icon weight="duotone" className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="font-bold text-sr-ink">{habit.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-sr-ink-2">{habit.detail}</p>
              </div>
            </motion.li>
          ))}
        </motion.ul>
      </TiltCard>
    </motion.div>
  );
}
