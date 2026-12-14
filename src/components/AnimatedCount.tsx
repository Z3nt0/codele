"use client";

import { useEffect } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";

const COUNT_EASE = [0.22, 1, 0.36, 1] as const;

export function AnimatedCount({ value }: { value: number }) {
  const reduceMotion = useReducedMotion();
  const count = useMotionValue(0);
  const rounded = useTransform(count, (latest) => Math.round(latest));

  useEffect(() => {
    if (reduceMotion) {
      count.set(value);
      return;
    }
    const controls = animate(count, value, { duration: Math.min(1.2, 0.4 + value * 0.04), ease: COUNT_EASE });
    return () => controls.stop();
  }, [count, value, reduceMotion]);

  return (
    <>
      <motion.span aria-hidden>{rounded}</motion.span>
      <span className="sr-only">{value}</span>
    </>
  );
}
