import { animate, useInView, useReducedMotion } from "motion/react";
import { type ComponentPropsWithoutRef, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

const COUNT_DURATION_SECONDS = 1.6;

interface NumberTickerProps extends ComponentPropsWithoutRef<"span"> {
  value: number;
  startValue?: number;
  decimalPlaces?: number;
}

/**
 * Angka yang menghitung naik saat terlihat di layar.
 *
 * Yang ditampilkan SELALU `value` kecuali animasi sedang berjalan. Jadi HTML dari server, crawler
 * Google, dan browser yang JavaScript-nya gagal tetap melihat angka asli, bukan `startValue`.
 */
export function NumberTicker({ value, startValue = 0, decimalPlaces = 0, className, ...props }: NumberTickerProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true, margin: "0px" });
  const reduceMotion = useReducedMotion();
  const [animatedValue, setAnimatedValue] = useState<number | null>(null);

  useEffect(() => {
    if (!isInView || reduceMotion) return;

    const controls = animate(startValue, value, {
      duration: COUNT_DURATION_SECONDS,
      ease: [0.2, 0.7, 0.2, 1],
      onUpdate: setAnimatedValue,
      onComplete: () => setAnimatedValue(null),
    });

    return () => {
      controls.stop();
      setAnimatedValue(null);
    };
  }, [isInView, reduceMotion, startValue, value]);

  const shown = animatedValue ?? value;

  return (
    <span
      ref={ref}
      className={cn("inline-block tracking-wider text-black tabular-nums dark:text-white", className)}
      {...props}
    >
      {new Intl.NumberFormat("id-ID", {
        minimumFractionDigits: decimalPlaces,
        maximumFractionDigits: decimalPlaces,
      }).format(shown)}
    </span>
  );
}
