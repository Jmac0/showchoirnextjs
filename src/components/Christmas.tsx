import { CSSProperties } from "react";

import styles from "@/src/styles/christmas.module.css";

// Christmas 2026 only, just for fun: falling snow and snow on top of the
// home page's cards. To take it all off, delete this file and
// src/styles/christmas.module.css and remove what imports them (search the
// code for "components/Christmas").

// Each flake's place, size and speed. Worked out the same way every time
// (not Math.random), so the page built on the server matches the browser's
// and React doesn't complain
const FLAKE_COUNT = 45;
const flakes = Array.from({ length: FLAKE_COUNT }, (_, i) => {
  const step = (n: number) => ((i * n) % 100) / 100;
  const size = 3 + step(37) * 6;
  return {
    left: `${step(61) * 100}%`,
    width: `${size}px`,
    height: `${size}px`,
    opacity: 0.4 + step(29) * 0.5,
    animationDuration: `${9 + step(53) * 12}s`,
    // negative, so the snow is already falling when the page opens
    animationDelay: `-${step(71) * 20}s`,
  } as CSSProperties;
});

export function Snowfall() {
  return (
    <div className={styles.snowfall} aria-hidden="true">
      {flakes.map((style, i) => (
        <span key={i} className={styles.flake} style={style} />
      ))}
    </div>
  );
}

// A lumpy drift of snow with a few drips over the edge, stretched to the
// width of whatever card it sits on (which needs the class "relative")
export function SnowCap() {
  return (
    <svg
      className={styles.snowCap}
      viewBox="0 0 200 22"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        fill="#f3f7fb"
        d="M0,13 C0,6 8,3 20,4 C32,0 48,5 62,3 C80,0 96,5 112,3 C130,0 148,5 164,3 C182,1 200,6 200,13 C200,16 196,15 190,15 L168,15 C164,15 164,21 160,21 C156,21 156,15 152,15 L112,16 C108,16 108,22 104,22 C100,22 100,16 96,16 L60,15 C57,15 57,19 54,19 C51,19 51,15 48,15 L28,15 C25,15 25,20 22,20 C19,20 19,15 16,15 L8,15 C3,15 0,16 0,13 Z"
      />
    </svg>
  );
}
