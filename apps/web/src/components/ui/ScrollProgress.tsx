'use client';

import { motion, useScroll, useSpring } from 'framer-motion';

/** Slim gradient progress ribbon pinned to the very top of the viewport. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 });
  return (
    <motion.div
      aria-hidden="true"
      className="fixed inset-x-0 top-0 z-[95] h-[3px] origin-left bg-gradient-to-r from-brand-600 via-brand-400 to-saffron-400"
      style={{ scaleX }}
    />
  );
}
