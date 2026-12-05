import { BookOpenTextIcon, BrainIcon, FireIcon, type Icon, LeafIcon, TextAaIcon } from "@phosphor-icons/react";

const HABITS: { icon: Icon; title: string; detail: string }[] = [
  { icon: FireIcon, title: "Streak harian", detail: "Naik sekali sehari. Kelewat sehari, ada penyelamat streak." },
  { icon: BrainIcon, title: "Brain Gym", detail: "Latihan singkat 5 soal, maksimal 10 menit." },
  { icon: BookOpenTextIcon, title: "Reading Habits", detail: "Baca artikel ditemani stopwatch. Untuk Premium." },
  { icon: TextAaIcon, title: "Mabok Vocab", detail: "Teks bahasa Inggris, timer, dan kartu kosakata. Untuk Premium." },
  { icon: LeafIcon, title: "Habit Anti Burnout", detail: "Kelas buat jaga ritme belajar. Buka ini sebelum belajar." },
];

export function HabitSystem({ className }: { className?: string }) {
  return (
    <section className={className}>
      <div className="rounded-sr-lg bg-linear-to-br from-sr-blue-700 to-sr-ink p-5 text-white shadow-sr-3 md:p-8">
        <h3 className="text-xl font-bold md:text-3xl">Sistem Habit Habitutor</h3>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/85 md:text-lg">
          Mulai dari 3 menit sehari. Tiap hari ada misi yang jelas, jadi kebiasaan belajarmu kebentuk pelan-pelan.
        </p>
        <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {HABITS.map((habit) => (
            <li key={habit.title} className="flex gap-3 rounded-sr-md bg-white/10 p-4 lg:flex-col">
              <habit.icon weight="duotone" className="size-8 shrink-0 text-sr-sun-400" />
              <div className="min-w-0">
                <p className="font-extrabold">{habit.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-white/85">{habit.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
