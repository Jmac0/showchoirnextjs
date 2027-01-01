import { track } from "@vercel/analytics";

import { getCookieChoice, isUntrackedPath } from "@/src/lib/cookieConsent";

/* Visitor statistics (Vercel Web Analytics), browser-side: which pages people
visit, and which visits end in a booking or a sign-up. No cookies and no names
or emails. It still waits for a yes on the cookie banner, like Meta's pixel. */

// A page address that's safe to count, or null if the page mustn't be counted
// (private pages, and links carrying someone's email or a reset token). What
// follows the ? is dropped, as it could hold anything (e.g. an offer code),
// except the utm_ tags that say which ad or email brought them.
export function countableUrl(address: string) {
  const url = new URL(address);
  if (isUntrackedPath(url.pathname)) return null;
  Array.from(url.searchParams.keys())
    .filter((key) => !key.startsWith("utm_"))
    .forEach((key) => url.searchParams.delete(key));
  url.hash = "";
  return url.toString();
}

type Events = {
  // which choir
  "Taster booked": { choir: string };
  // sent on to GoCardless or Stripe - not paid yet
  "Join started": { membership: "Monthly" | "Flexi" };
};

export function countEvent<Name extends keyof Events>(
  name: Name,
  details: Events[Name]
) {
  if (
    getCookieChoice() !== "accepted" ||
    isUntrackedPath(window.location.pathname)
  )
    return;
  track(name, details);
}
