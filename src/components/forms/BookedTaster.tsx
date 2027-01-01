import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import { BLOCKS } from "@contentful/rich-text-types";
import axios from "axios";
import { useEffect, useRef, useState } from "react";

import { SparkleBurst } from "@/src/components/SparkleBurst";
import { UserMessage } from "@/src/components/UserMessage";
import {
  calendarFileUrl,
  DaysOff,
  googleCalendarUrl,
  nextRehearsal,
  Rehearsal,
} from "@/src/lib/calendarEvent";
import { formatHolidayDate } from "@/src/lib/holidaysShared";
import { jumpTo } from "@/src/lib/jumpTo";
import { richTextLines } from "@/src/lib/structuredData";
import { choirOpensOn } from "@/src/lib/venues";
import { VenueType } from "@/src/types/types";

// renders paragraphs as spans (not <p>) so the address text isn't overridden
// by the global `p { text-gray-300; leading-7 }` rule in global.css
export const addressFormatOptions = {
  renderNode: {
    [BLOCKS.PARAGRAPH]: (_node: unknown, children: React.ReactNode) => (
      <span className="block">{children}</span>
    ),
  },
};

const CALENDAR_LINK =
  "rounded-full border-2 border-lightGold px-5 py-2 font-bold text-lightGold hover:bg-lightGold hover:text-black";

type Props = {
  className?: string;
  // the choir they booked, e.g. "Dorking", and its details if the page has them
  choir: string;
  venue?: VenueType;
  message: string;
  onBookAnother: () => void;
};

// Takes the booking form's place once a taster is booked: where and when to
// come, and a way to put it in their calendar
export function BookedTaster({
  className,
  choir,
  venue,
  message,
  onBookAnother,
}: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [sparkleBurst, setSparkleBurst] = useState(0);
  const [rehearsal, setRehearsal] = useState<Rehearsal | null>(null);

  // The form they were in has gone, so take the keyboard and screen readers
  // (and the page, if it has moved) to the good news
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    setSparkleBurst(1);
    jumpTo(heading.current, 96);
  }, []);

  // Only offer a date once we know about any holidays, so nobody is sent to a
  // closed hall
  useEffect(() => {
    let cancelled = false;
    if (venue) {
      axios
        .get<{ days_off?: DaysOff[] }>("/api/holidays/current")
        .then(({ data }) => {
          if (cancelled || !data.days_off) return;
          setRehearsal(
            nextRehearsal({
              choirDayOfWeek: venue.choirDayOfWeek,
              time: venue.time,
              daysOff: data.days_off,
              notBefore: choirOpensOn(venue.location),
            })
          );
        })
        .catch(() => {
          // No calendar buttons - the day and time are still shown
        });
    }
    return () => {
      cancelled = true;
    };
  }, [venue]);

  const calendarEntry = rehearsal && {
    title: `Show Choir ${choir} - free taster`,
    // without the "Launching January 19th" note typed above a new choir's
    // address
    location: richTextLines(venue?.address)
      .filter((line) => !/^launching\b/i.test(line))
      .join(", "),
    details:
      "Your free taster session. Just bring a bottle of water. Any questions, call Angela on 07957 928099.",
    start: rehearsal.start,
    end: rehearsal.end,
  };

  return (
    <div
      className={`mb-8 flex w-full flex-col items-center gap-4 rounded-md border-2 border-lightGold bg-gradient-to-br from-lightBlack/75 to-black/75 p-5 text-center text-gray-50 ${className}`}
    >
      <div className="relative">
        <h2 ref={heading} tabIndex={-1} className="p-0 focus:outline-none">
          See you at Show Choir {choir}!
        </h2>
        <SparkleBurst burst={sparkleBurst} />
      </div>
      <UserMessage message={message} isError={false} showMessage />

      {venue && (
        <div className="w-full max-w-md rounded-md border border-lightGold bg-slate-400/20 p-4 text-gray-100">
          <p className="m-0 text-xl font-bold text-white">
            {venue.choirDayOfWeek}s, {venue.time}
          </p>
          <address className="mt-2 font-bold not-italic leading-snug">
            {documentToReactComponents(venue.address, addressFormatOptions)}
          </address>
          {venue.parking && (
            <p className="m-0 mt-3 text-sm text-gray-200">{venue.parking}</p>
          )}
        </div>
      )}

      {calendarEntry && (
        <div className="flex flex-col items-center gap-3">
          <p className="m-0">
            The next rehearsal is{" "}
            <strong className="text-lightGold">
              {formatHolidayDate(rehearsal.date)}
            </strong>
            . Add it to your calendar:
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <a
              className={CALENDAR_LINK}
              href={googleCalendarUrl(calendarEntry)}
              target="_blank"
              rel="noreferrer"
            >
              Google
            </a>
            <a
              className={CALENDAR_LINK}
              href={calendarFileUrl(calendarEntry)}
              download="show-choir-taster.ics"
            >
              Apple or Outlook
            </a>
          </div>
        </div>
      )}

      <p className="m-0 max-w-md">
        Just turn up with a bottle of water, and we&apos;ll look after the rest.
        Any questions, call Angela on{" "}
        <a className="text-yellow-50" href="tel:+447957928099">
          07957 928099
        </a>
        .
      </p>
      <button
        type="button"
        className="underline hover:text-lightGold"
        onClick={onBookAnother}
      >
        Book another taster
      </button>
    </div>
  );
}

BookedTaster.defaultProps = { className: "", venue: undefined };
