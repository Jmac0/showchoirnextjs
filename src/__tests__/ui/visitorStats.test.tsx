import { render } from "@testing-library/react";
import { track } from "@vercel/analytics";
import { Analytics } from "@vercel/analytics/react";

import { VisitorStats } from "@/src/components/VisitorStats";
import { countableUrl, countEvent } from "@/src/lib/visitorStats";

jest.mock("@vercel/analytics", () => ({ track: jest.fn() }));
jest.mock("@vercel/analytics/react", () => ({
  Analytics: jest.fn(() => null),
}));

const answer = (choice: string) => {
  document.cookie = `show_choir_cookie_choice_2=${choice}; Path=/`;
};

beforeEach(() => {
  jest.clearAllMocks();
  document.cookie = "show_choir_cookie_choice_2=; Max-Age=0; Path=/";
});

describe("Visitor statistics", () => {
  it.each(["", "rejected"])("counts nothing with the answer '%s'", (choice) => {
    if (choice) answer(choice);
    render(<VisitorStats />);
    countEvent("Taster booked", { choir: "Dorking" });
    expect(Analytics).not.toHaveBeenCalled();
    expect(track).not.toHaveBeenCalled();
  });

  it("counts visits and bookings after a yes", () => {
    answer("accepted");
    render(<VisitorStats />);
    countEvent("Taster booked", { choir: "Dorking" });
    expect(Analytics).toHaveBeenCalled();
    expect(track).toHaveBeenCalledWith("Taster booked", { choir: "Dorking" });
  });

  it("never counts private pages", () => {
    answer("accepted");
    render(<VisitorStats />);
    const { beforeSend } = (Analytics as jest.Mock).mock.calls[0][0];
    const visit = (url: string) => beforeSend({ type: "pageview", url });
    expect(
      visit("https://www.show-choir.co.uk/auth/reset-password?token=abc")
    ).toBeNull();
    expect(visit("https://www.show-choir.co.uk/members/dashboard")).toBeNull();
    expect(visit("https://www.show-choir.co.uk/walton?code=SECRET")).toEqual({
      type: "pageview",
      url: "https://www.show-choir.co.uk/walton",
    });
  });

  it("keeps only the tags that say which ad brought them", () => {
    expect(
      countableUrl(
        "https://www.show-choir.co.uk/walton?utm_source=fb&email=a@b.com&fbclid=1#book"
      )
    ).toBe("https://www.show-choir.co.uk/walton?utm_source=fb");
  });
});
