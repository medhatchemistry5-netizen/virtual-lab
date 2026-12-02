"use client";

import { motion } from "framer-motion";

export type VirtualHandState = "waiting" | "arriving" | "holding" | "pouring" | "placing";

const handPose = {
  waiting: { x: 0, y: 0, rotateX: 0, rotateY: 0, rotateZ: 0, scale: 1 },
  arriving: { x: -128, y: -92, rotateX: 12, rotateY: -10, rotateZ: -14, scale: 1.03 },
  holding: { x: -145, y: -116, rotateX: 18, rotateY: -14, rotateZ: -8, scale: 1.07 },
  pouring: { x: -128, y: -98, rotateX: 24, rotateY: -18, rotateZ: 36, scale: 1.1 },
  placing: { x: -95, y: -62, rotateX: 8, rotateY: -8, rotateZ: 7, scale: 1.02 },
};

export function VirtualHand({ state }: { state: VirtualHandState }) {
  const shadowPose = {
    waiting: { x: 0, y: 0, scaleX: 1, opacity: 0.3 },
    arriving: { x: -114, y: -36, scaleX: 0.76, opacity: 0.2 },
    holding: { x: -128, y: -48, scaleX: 0.68, opacity: 0.17 },
    pouring: { x: -110, y: -40, scaleX: 0.62, opacity: 0.16 },
    placing: { x: -84, y: -25, scaleX: 0.82, opacity: 0.24 },
  }[state];

  return (
    <>
      <motion.div
        className="pointer-events-none absolute bottom-[94px] right-1 z-20 h-8 w-24 rounded-[50%] bg-black blur-md"
        animate={shadowPose}
        transition={{ type: "spring", stiffness: 75, damping: 17 }}
        aria-hidden="true"
      />
      <motion.div
        className="pointer-events-none absolute bottom-[110px] right-6 z-30 h-[108px] w-[96px]"
        animate={handPose[state]}
        transition={{ type: "spring", stiffness: 78, damping: 16, mass: 0.85 }}
        style={{ transformStyle: "preserve-3d", perspective: 700 }}
        role="img"
        aria-label="يد افتراضية تتحرك للتعامل مع أدوات المختبر"
      >
        <svg viewBox="0 0 96 108" className="h-full w-full drop-shadow-[0_8px_7px_rgba(0,0,0,.4)]">
          <defs>
            <linearGradient id="hand-skin" x1="0" x2="1" y1="0" y2="1">
              <stop offset="0" stopColor="#ffe2c2" />
              <stop offset=".38" stopColor="#e9a978" />
              <stop offset=".72" stopColor="#ca8054" />
              <stop offset="1" stopColor="#8e4d35" />
            </linearGradient>
            <linearGradient id="hand-highlight" x1="0" x2="1">
              <stop offset="0" stopColor="#fff7ed" stopOpacity=".9" />
              <stop offset="1" stopColor="#fff7ed" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M29 52 27 22q0-7 6-7t7 7l2 23-1-33q0-7 7-7t7 7l1 34 1-27q0-7 7-7t7 7l-1 32 4-17q2-7 8-5t4 9l-7 31q-4 18-21 25l-4 11H32l-1-12q-13-7-17-23L9 58q-2-8 5-10t10 6l5 8Z"
            fill="url(#hand-skin)"
            stroke="#7c3f2a"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M34 22v29m15-39v39m14-28v28m14-9-5 18" fill="none" stroke="url(#hand-highlight)" strokeWidth="3" strokeLinecap="round" />
          <path d="M33 87q13 6 29-1m-28 10 1 7" fill="none" stroke="#8e4d35" strokeWidth="2" opacity=".7" />
          <path d="M31 19q2-5 7-1m9-11q5-4 9 1m5 7q4-3 8 1" fill="none" stroke="#fff7ed" strokeWidth="2" strokeLinecap="round" opacity=".8" />
        </svg>
      </motion.div>
    </>
  );
}
