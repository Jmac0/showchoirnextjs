import { faStar } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";

import { googleReviews } from "@/src/lib/googleReviews";
import styles from "@/src/styles/stage.module.css";

// What members said on Google, on a choir's page. Nothing is shown for a
// choir with no reviews
export function GoogleReviews({ town }: { town: string }) {
  const reviews = googleReviews(town);
  if (!reviews.length) return null;
  return (
    <section className="bg-black px-4 pb-12 pt-16 md:px-10">
      <div className="mx-auto max-w-6xl">
        <h2
          className={`${styles.display} ${styles.sectionTitle} mb-10 text-center text-white`}
        >
          What our <span className={styles.goldText}>members say</span>
        </h2>
        <div
          className={`grid gap-6 ${
            reviews.length > 2 ? "md:grid-cols-3" : "md:grid-cols-2"
          }`}
        >
          {reviews.map(({ quote, name }) => (
            <figure
              key={name}
              className="m-0 flex flex-col items-center rounded-3xl border-2 border-lightGold bg-lightBlack p-6 text-center transition hover:shadow-[0_0_25px_rgba(222,204,120,0.45)] md:p-8"
            >
              <div
                role="img"
                aria-label="Five stars out of five"
                className="mb-4 flex gap-1 text-2xl text-lightGold"
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <FontAwesomeIcon key={star} icon={faStar} />
                ))}
              </div>
              <blockquote className="m-0 text-lg leading-relaxed text-white">
                &ldquo;{quote}&rdquo;
              </blockquote>
              <figcaption className="mt-auto pt-4 font-bold text-lightGold">
                {name}
                <span className="block text-sm font-normal text-gray-300">
                  Google review
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
