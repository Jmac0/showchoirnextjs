import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
// import { PageItemType } from "@/src/types/types";
import { useSession as mockUseSession } from "next-auth/react";

import { Nav } from "@/src/components/Navigation/Nav";

export type PageItemType = {
  slug: string;
  displayText: string;
  order: number;
}[];

const pathData: PageItemType = [
  { slug: "about-show-choir-surrey", displayText: "About", order: 2 },
  { slug: "show-choir-membership-options", displayText: "Join", order: 3 },
  { slug: "show-choir-member-area", displayText: "Login", order: 4 },
  { slug: "contact", displayText: "Contact", order: 7 },
];

// the same object every time, like the real one: a new one closes the menu
const mockRouter = { pathname: "/" };
jest.mock("next/router", () => ({
  useRouter: () => mockRouter,
}));
// Typecast the mock function to allow mockReturnValue
const useSession = mockUseSession as jest.Mock;

jest.mock("next-auth/react", () => ({
  useSession: jest.fn(),
}));
useSession.mockReturnValue([null]);
describe("Navigation component", () => {
  it(
    "should render the navigation component with 2 nav elements, one" +
      " mobile one desktop",
    () => {
      render(<Nav pathData={pathData} />);

      expect(screen.getAllByRole("navigation")).toHaveLength(2);
    }
  );

  it("Should render 2 of each navigation link, one for desktop and one for mobile", () => {
    render(<Nav pathData={pathData} />);
    expect(screen.getAllByRole("link", { name: /home/i })).toHaveLength(2);
    expect(screen.getAllByRole("link", { name: /about/i })).toHaveLength(2);
    expect(screen.getAllByRole("link", { name: /join/i })).toHaveLength(2);
    expect(screen.getAllByRole("link", { name: /login/i })).toHaveLength(2);
    expect(screen.getAllByRole("link", { name: /contact/i })).toHaveLength(2);
  });

  describe("Book a free taster", () => {
    const bookLinks = () =>
      screen.queryAllByRole("link", { name: "Book a free taster" });
    const scrollTo = window.scrollTo as jest.Mock;
    beforeEach(() => {
      mockRouter.pathname = "/";
      scrollTo.mockReset();
    });

    it("goes to the home page's form from a page without one", () => {
      render(<Nav pathData={pathData} />);
      expect(bookLinks()).toHaveLength(2);
      bookLinks().forEach((link) =>
        expect(link).toHaveAttribute("href", "/#book")
      );
    });

    it("closes the phone menu, then goes to the page's own form", async () => {
      render(
        <>
          <Nav pathData={pathData} />
          <section id="book" />
        </>
      );
      await userEvent.click(screen.getByTestId("hamburger-icon"));
      expect(document.body.style.position).toBe("fixed");
      scrollTo.mockImplementation(() =>
        // pinned = it couldn't scroll yet
        expect(document.body.style.position).toBe("")
      );
      await userEvent.click(bookLinks()[0]);
      // back to where they were, then to the form
      expect(scrollTo).toHaveBeenCalledTimes(2);
    });

    it.each(["/members/dashboard", "/monthly-membership"])(
      "isn't on %s",
      (pathname) => {
        mockRouter.pathname = pathname;
        render(<Nav pathData={pathData} />);
        expect(bookLinks()).toHaveLength(0);
      }
    );
  });
});
