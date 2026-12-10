import { cn } from "@/lib/utils";
import { SOURCES, type WrongSource } from "./wrong-logic";

const TONE: Record<WrongSource, string> = {
  tryout: "bg-sr-orange-100 text-sr-orange-700",
  kelas: "bg-sr-blue-100 text-sr-blue-700",
  brainGym: "bg-sr-sun-100 text-sr-amber-700",
  paket: "bg-emerald-50 text-emerald-700",
};

export function SourceTag({ source }: { source: WrongSource }) {
  return (
    <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-extrabold", TONE[source])}>
      {SOURCES.find((s) => s.value === source)?.label}
    </span>
  );
}
