// Members' quotes for a choir's page, from the venue's "testimonials" field
// in Contentful: one per line, the quote then a dash and the first name, e.g.
//   I was so nervous, but everyone was lovely! - Sue
// Quote marks are optional (they're added on the page). A line with no name
// is shown without one. Browser-safe.

import { choirName } from "@/src/lib/venues";

export type Testimonial = {
  quote: string;
  name: string | null;
  // whose choir, where quotes from several are shown together (home page)
  town?: string;
};

export function parseTestimonials(text?: string | null): Testimonial[] {
  if (!text) return [];
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      // the last dash with spaces round it (-, – or —) comes before the name
      const match = line.match(/^(.*\S)\s+[-–—]\s+([^-–—]+)$/);
      const quote = (match ? match[1] : line)
        .replace(/^["“'‘]+|["”'’]+$/g, "")
        .trim();
      return { quote, name: match ? match[2].trim() : null };
    })
    .filter((testimonial) => testimonial.quote);
}

// For the home page: the first quote from each choir that has any, in the
// order the choirs are set in Contentful
export function oneQuotePerChoir(
  venues: { location: string; order: number; testimonials?: string | null }[]
): Testimonial[] {
  return [...venues]
    .sort((a, b) => a.order - b.order)
    .flatMap(({ location, testimonials }) =>
      parseTestimonials(testimonials)
        .slice(0, 1)
        .map((quote) => ({ ...quote, town: choirName(location) }))
    );
}
