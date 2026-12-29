import { CSSProperties } from "react";

import styles from "@/src/styles/newyear.module.css";
import stage from "@/src/styles/stage.module.css";

// New Year 2027 only, just for fun: fireworks in the sky of the home page's
// hero and a "Happy 2027" sign. To take it all off, delete this file and
// src/styles/newyear.module.css and remove what imports them (search the
// code for "components/NewYear").

const COLOURS = ["#decc78", "#ffffff", "#ff8fb1", "#8fd3ff", "#fff7d1"];
const SPARKS = 16;

// Where each firework goes off, its colour and its timing. Fixed numbers
// (not Math.random), so the page built on the server matches the browser's
// and React doesn't complain
const fireworks = [
  { left: 12, top: 18, colour: 0, delay: 0 },
  { left: 78, top: 14, colour: 2, delay: 1.1 },
  { left: 45, top: 8, colour: 1, delay: 2.3 },
  { left: 88, top: 38, colour: 3, delay: 3.2 },
  { left: 25, top: 40, colour: 4, delay: 4.4 },
  { left: 62, top: 28, colour: 0, delay: 5.3 },
];

export function Fireworks() {
  return (
    <div className={styles.sky} aria-hidden="true">
      {fireworks.map((fw) => (
        <div
          key={`${fw.left}-${fw.top}`}
          className={styles.firework}
          style={
            {
              left: `${fw.left}%`,
              top: `${fw.top}%`,
              "--colour": COLOURS[fw.colour],
              // how far the rocket climbs: from the bottom of the hero
              "--rise": `${100 - fw.top}svh`,
            } as CSSProperties
          }
        >
          <span
            className={styles.rocket}
            style={{ animationDelay: `${fw.delay}s` }}
          />
          {Array.from({ length: SPARKS }, (_, i) => (
            <span
              // eslint-disable-next-line react/no-array-index-key
              key={i}
              className={styles.spark}
              style={
                {
                  "--angle": `${(360 / SPARKS) * i}deg`,
                  animationDelay: `${fw.delay}s`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      ))}
    </div>
  );
}

// A gold sign in the poster lettering, like the theatre's own billboard
export function HappyNewYear() {
  return (
    <div className={styles.sign}>
      <p className="m-0 text-sm font-bold uppercase tracking-[0.3em] text-white md:text-base">
        ✦ Happy New Year ✦
      </p>
      <p
        className={`${stage.display} ${stage.goldText} m-0 text-6xl md:text-7xl`}
      >
        2027
      </p>
    </div>
  );
}
