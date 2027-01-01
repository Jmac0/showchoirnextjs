import { render, screen } from "@testing-library/react";

import { GoogleReviews } from "@/src/components/GoogleReviews";

describe("Google reviews on a choir's page", () => {
  it.each([
    ["Banstead", 2],
    ["Cobham", 2],
    ["Dorking", 3],
    ["Leatherhead", 2],
    ["West Byfleet", 3],
  ])(
    "gives %s its %i, each with five stars and a first name and initial",
    (town, count) => {
      const { container } = render(<GoogleReviews town={town} />);
      expect(container.querySelectorAll("blockquote")).toHaveLength(count);
      const stars = screen.getAllByRole("img", { name: /five stars/i });
      expect(stars).toHaveLength(count);
      stars.forEach((row) =>
        expect(row.querySelectorAll("svg")).toHaveLength(5)
      );
      container
        .querySelectorAll("figcaption")
        .forEach((caption) =>
          expect(caption.textContent).toMatch(/^[A-Z][a-z]+ [A-Z]\.Google/)
        );
    }
  );

  it("shows nothing for Walton", () => {
    const { container } = render(<GoogleReviews town="Walton on Thames" />);
    expect(container).toBeEmptyDOMElement();
  });
});
