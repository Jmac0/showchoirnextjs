import { fireEvent, render, screen } from "@testing-library/react";

import { RaveReviews } from "@/src/components/RaveReviews";

describe("Reviews on the home page", () => {
  it("shows every review once, with five stars and a name", () => {
    const { container } = render(<RaveReviews />);
    expect(screen.getAllByRole("listitem")).toHaveLength(12);
    expect(screen.getAllByRole("img", { name: /five stars/i })).toHaveLength(
      12
    );
    const names = Array.from(container.querySelectorAll("figcaption")).map(
      (caption) => caption.textContent
    );
    expect(new Set(names).size).toBe(12);
  });

  it("switches off the arrow that has nowhere to go", () => {
    render(<RaveReviews />);
    const row = screen.getByRole("list", { name: "Reviews" });
    Object.defineProperty(row, "clientWidth", { value: 300 });
    Object.defineProperty(row, "scrollWidth", { value: 1000 });
    const back = screen.getByRole("button", { name: "Previous reviews" });
    const more = screen.getByRole("button", { name: "More reviews" });

    fireEvent.scroll(row);
    expect(back).toBeDisabled();
    expect(more).toBeEnabled();

    row.scrollLeft = 700;
    fireEvent.scroll(row);
    expect(back).toBeEnabled();
    expect(more).toBeDisabled();
  });

  it("links to the real ones on Google, keeping this page open", () => {
    render(<RaveReviews />);
    const link = screen.getByRole("link", { name: /see them on google/i });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute(
      "href",
      expect.stringContaining("google.com/maps/place/Show+Choir")
    );
  });
});
