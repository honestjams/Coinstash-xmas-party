"use client";

import { motion } from "framer-motion";

const PIECES = Array.from({ length: 60 }, (_, i) => i);
const COLORS = ["#2ee6a6", "#ff4d5e", "#ffc857", "#ffffff"];

export function Confetti() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {PIECES.map((i) => {
        const left = (i * 37) % 100;
        const delay = (i % 10) * 0.12;
        const size = 6 + (i % 4) * 3;
        return (
          <motion.span
            key={i}
            className="absolute top-0 rounded-sm"
            style={{ left: `${left}%`, width: size, height: size * 1.6, background: COLORS[i % COLORS.length] }}
            initial={{ y: -40, rotate: 0, opacity: 1 }}
            animate={{ y: "110vh", rotate: 360 + i * 20, opacity: [1, 1, 0] }}
            transition={{ duration: 3.5 + (i % 5) * 0.4, delay, ease: "easeIn" }}
          />
        );
      })}
    </div>
  );
}
