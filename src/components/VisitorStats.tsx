import { Analytics } from "@vercel/analytics/react";

import { useCookieChoice } from "@/src/lib/cookieConsent";
import { countableUrl } from "@/src/lib/visitorStats";

// Checked for every page visit and event before it's sent: leaves out private
// pages and anything personal in the address
const beforeSend = <Sent extends { url: string }>(event: Sent) => {
  const url = countableUrl(event.url);
  return url ? { ...event, url } : null;
};

// Counts page visits (Vercel Web Analytics), only after a yes on the cookie
// banner. Saying no later reloads the page (CookieBanner), which stops it. Off
// while developing. Needs Web Analytics switched on in the Vercel project.
export function VisitorStats() {
  const choice = useCookieChoice();
  if (choice !== "accepted" || process.env.NODE_ENV === "development")
    return null;
  return <Analytics beforeSend={beforeSend} />;
}
