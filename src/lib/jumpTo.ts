// Moves the page straight to something, leaving a gap above it. Uses scrollTo
// because on pages that glide when scrolled (PhoneBookBar), scrollIntoView can
// glide even when told not to, and a glide that starts just as the page changes
// can stop part way.
export function jumpTo(element: Element | null, gap = 0) {
  if (!element) return;
  window.scrollTo({
    top: element.getBoundingClientRect().top + window.scrollY - gap,
    behavior: "instant",
  });
}
