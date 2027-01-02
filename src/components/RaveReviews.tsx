import {
  faChevronLeft,
  faChevronRight,
  faStar,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect, useRef, useState } from "react";

import { allGoogleReviews, GOOGLE_REVIEWS_URL } from "@/src/lib/googleReviews";
import styles from "@/src/styles/stage.module.css";

const ARROW =
  "flex h-12 w-12 items-center justify-center rounded-full border-2 border-lightGold text-xl text-lightGold transition hover:bg-lightGold hover:text-black disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-lightGold";

// Every Google review in one row, for the home page: swiped on a phone, moved
// with the arrows on a computer. It never moves by itself, so nobody has to
// chase a quote they're reading
export function RaveReviews() {
  const row = useRef<HTMLUListElement>(null);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);

  const checkEnds = () => {
    const list = row.current;
    if (!list) return;
    // a few pixels' leeway, as browsers stop at fractions of one
    setAtStart(list.scrollLeft < 8);
    setAtEnd(list.scrollLeft + list.clientWidth > list.scrollWidth - 8);
  };

  useEffect(() => {
    checkEnds();
    window.addEventListener("resize", checkEnds);
    return () => window.removeEventListener("resize", checkEnds);
  }, []);

  // along by as many whole cards as fit
  const move = (direction: 1 | -1) => {
    const list = row.current;
    const card = list?.querySelector("li");
    if (!list || !card) return;
    const gap = parseFloat(getComputedStyle(list).columnGap) || 0;
    const step = card.offsetWidth + gap;
    const cards = Math.max(1, Math.floor((list.clientWidth + gap) / step));
    list.scrollBy({
      left: direction * cards * step,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  };

  return (
    <section
      aria-labelledby="reviews-title"
      className={`${styles.spotlight} relative w-full overflow-hidden px-4 pb-10 pt-20 md:px-10 md:pt-28`}
    >
      <span
        className={`${styles.star} left-[6%] top-[12%] h-7 w-7 md:h-12 md:w-12`}
      />
      <span
        className={`${styles.star} right-[7%] top-[20%] h-5 w-5 [animation-delay:-1.3s] md:h-9 md:w-9`}
      />
      <div className="mx-auto max-w-6xl">
        <h2
          id="reviews-title"
          className={`${styles.display} ${styles.sectionTitle} mb-3 text-center text-white`}
        >
          Rave <span className={styles.goldText}>reviews</span>
        </h2>
        <p className="mb-10 text-center text-xl text-gray-100">
          What our members say about us on Google
        </p>

        {/* tabIndex: so the row can also be moved with the arrow keys.
            The padding leaves room for the cards' lift and glow */}
        <ul
          ref={row}
          onScroll={checkEnds}
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          aria-label="Reviews"
          className={`${styles.reviewRow} m-0 flex list-none flex-row items-stretch gap-5 px-1 py-4`}
        >
          {allGoogleReviews().map(({ quote, name }) => (
            <li
              key={name}
              className="w-[85%] shrink-0 snap-center md:w-[calc((100%-1.25rem)/2)] md:snap-start lg:w-[calc((100%-2.5rem)/3)]"
            >
              <figure className="relative m-0 flex h-full flex-col overflow-hidden rounded-3xl border-4 border-double border-lightGold bg-lightBlack p-6 transition duration-300 hover:-translate-y-1 hover:shadow-[0_0_25px_rgba(222,204,120,0.45)] md:p-8">
                {/* a big faint quote mark behind the words */}
                <span
                  aria-hidden="true"
                  className={`${styles.display} pointer-events-none absolute -bottom-28 right-4 text-[11rem] text-lightGold/10`}
                >
                  &rdquo;
                </span>
                <div
                  role="img"
                  aria-label="Five stars out of five"
                  className="mb-4 flex gap-1 text-2xl text-lightGold"
                >
                  {[1, 2, 3, 4, 5].map((star) => (
                    <FontAwesomeIcon key={star} icon={faStar} />
                  ))}
                </div>
                <blockquote className="relative m-0 text-xl font-semibold leading-relaxed text-white">
                  &ldquo;{quote}&rdquo;
                </blockquote>
                <figcaption className="relative mt-auto pt-6 text-lightGold">
                  <span className={`${styles.display} text-2xl`}>{name}</span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>

        <div className="mt-4 flex justify-center gap-4">
          <button
            type="button"
            aria-label="Previous reviews"
            disabled={atStart}
            onClick={() => move(-1)}
            className={ARROW}
          >
            <FontAwesomeIcon icon={faChevronLeft} />
          </button>
          <button
            type="button"
            aria-label="More reviews"
            disabled={atEnd}
            onClick={() => move(1)}
            className={ARROW}
          >
            <FontAwesomeIcon icon={faChevronRight} />
          </button>
        </div>
        {/* so people can see they're real. Kept small, and in a new tab, so
            the booking button stays the main thing to press */}
        <p className="m-0 mt-5 text-center">
          <a
            href={GOOGLE_REVIEWS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-base text-lightGold underline underline-offset-4 transition hover:text-white"
          >
            See them on Google
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </p>
      </div>
    </section>
  );
}
