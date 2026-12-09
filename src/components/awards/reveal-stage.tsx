"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";

type Revealed = {
  id: number;
  emoji: string;
  title: string;
  description: string;
  winners: string[];
  votes: number;
};

/** Drumroll → winner. Keyed by award id, so it only plays once per reveal. */
export function RevealStage({ award }: { award: Revealed }) {
  const [step, setStep] = useState<"intro" | "drumroll" | "winner">("intro");

  useEffect(() => {
    const t1 = setTimeout(() => setStep("drumroll"), 2500);
    const t2 = setTimeout(() => setStep("winner"), 6000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  return (
    <div className="flex flex-1 flex-col items-center justify-center text-center">
      <motion.div
        initial={{ scale: 0.6, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 180, damping: 14 }}
        className="text-[12vh] leading-none"
      >
        {award.emoji}
      </motion.div>
      <motion.h1
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="mt-[2vh] font-display text-[7vh] font-extrabold leading-tight tracking-tight"
      >
        {award.title}
      </motion.h1>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="mt-[1vh] max-w-[60vw] text-[2.6vh] text-muted"
      >
        {award.description}
      </motion.p>

      <div className="mt-[6vh] flex min-h-[16vh] items-center justify-center">
        <AnimatePresence mode="wait">
          {step === "drumroll" ? (
            <motion.p
              key="drum"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, scale: [1, 1.08, 1] }}
              exit={{ opacity: 0 }}
              transition={{ scale: { repeat: Infinity, duration: 0.4 } }}
              className="font-mono text-[5vh] font-bold uppercase tracking-[0.3em] text-gold"
            >
              🥁 And the winner is…
            </motion.p>
          ) : step === "winner" ? (
            <motion.div
              key="winner"
              initial={{ scale: 0.3, opacity: 0, rotate: -4 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 220, damping: 12 }}
            >
              <p className="font-mono text-[2.4vh] font-bold uppercase tracking-[0.3em] text-gold">
                {award.winners.length > 1 ? "Joint winners" : "Winner"}
              </p>
              <p className="mt-[1vh] font-display text-[11vh] font-extrabold leading-none text-primary drop-shadow-[0_0_40px_var(--glow)]">
                {award.winners.length ? award.winners.join(" & ") : "Nobody voted 🤷"}
              </p>
              {award.votes ? (
                <p className="mt-[2vh] font-mono text-[2.4vh] text-muted">
                  {award.votes} {award.votes === 1 ? "vote" : "votes"}
                </p>
              ) : null}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
      {step === "winner" ? <Confetti /> : null}
    </div>
  );
}

const PIECES = Array.from({ length: 60 }, (_, i) => i);
const COLORS = ["#2ee6a6", "#ff4d5e", "#ffc857", "#ffffff"];

function Confetti() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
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
