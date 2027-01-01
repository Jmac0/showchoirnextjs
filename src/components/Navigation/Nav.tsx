import Link from "next/link";
import { useRouter } from "next/router";
import { useSession } from "next-auth/react";
import React, { useEffect, useRef, useState } from "react";

import Hamburger from "@/src/components/Navigation/Hamburger";
import { isUntrackedPath } from "@/src/lib/cookieConsent";
import { jumpTo } from "@/src/lib/jumpTo";
import type { PageItemType } from "@/src/types/types";

const JOINING_PAGES = [
  "/monthly-membership",
  "/flexi-membership",
  "/new-account-redirect-page",
];

export function Nav({ pathData = [] }: PageItemType) {
  const { data: session } = useSession();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // Spread props to avoid read-only error
  const paths = [...pathData];
  // Sort order of menu items by order property
  const sortedItems = paths.sort((a, b) => (a.order < b.order ? -1 : 1));

  useEffect(() => {
    setOpen(false);
  }, [router]);

  useEffect(() => {
    // Lock body scroll when the menu drawer is open.
    // `overflow: hidden` alone isn't enough on mobile Safari/Chrome, which still
    // allow touch-scrolling behind an open drawer, so pin the body in place too.
    if (!open) return undefined;
    const { body } = document;
    const { scrollY } = window;
    const { pathname } = window.location;
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.width = "100%";
    body.style.overflow = "hidden";
    // When the drawer closes (or the page changes): unpin, and go back to where
    // they were - unless they've moved to another page, which starts at its top
    return () => {
      body.style.position = "";
      body.style.top = "";
      body.style.width = "";
      body.style.overflow = "";
      if (window.location.pathname === pathname) {
        // "instant", as some pages glide when scrolled (PhoneBookBar)
        window.scrollTo({ top: scrollY, behavior: "instant" });
      }
    };
  }, [open]);

  // "Book a free taster": down to this page's own booking form if it has one,
  // otherwise the link goes to the home page's
  const bookingWaiting = useRef(false);
  const handleBook = (event: React.MouseEvent) => {
    if (!document.getElementById("book")) {
      setOpen(false);
      return;
    }
    event.preventDefault();
    if (open) {
      // the page can't scroll until the drawer has closed
      bookingWaiting.current = true;
      setOpen(false);
    } else {
      document.getElementById("book")?.scrollIntoView({ behavior: "smooth" });
    }
  };
  useEffect(() => {
    if (open || !bookingWaiting.current) return;
    bookingWaiting.current = false;
    jumpTo(document.getElementById("book"));
  }, [open]);
  // Not for members, or people already filling in a joining form
  const showBooking =
    !isUntrackedPath(router.pathname) &&
    !JOINING_PAGES.includes(router.pathname);

  const handleClick = (): void => {
    setOpen(!open);
  };

  const desktopMenuItems = sortedItems.map(
    (item: { slug: string; displayText: string }) => (
      <Link
        key={item.slug}
        href={`/${
          item.displayText === "Login" && session
            ? "members/dashboard"
            : item.slug
        }`}
        className={`${item.displayText.toLowerCase()}-desktop px-2
        font-heading text-xl text-white hover:text-amber-200 hover:underline xl:px-3 xl:text-2xl`}
      >
        {item.displayText === "Login" && session ? "Members" : item.displayText}
      </Link>
    )
  );

  const mobileMenuItems = sortedItems.map(
    (item: { slug: string; displayText: string }) => (
      <Link
        key={item.slug}
        href={`/${
          item.displayText === "Login" && session
            ? "members/dashboard"
            : item.slug
        }`}
        className={`${item.displayText.toLowerCase()}-mobile mb-10 px-3 
        font-heading text-3xl text-lightBlack hover:text-gray-600`}
      >
        {item.displayText === "Login" && session ? "Members" : item.displayText}
      </Link>
    )
  );

  return (
    <>
      <Hamburger handleClick={handleClick} open={open} />
      {/* drawer */}
      <nav
        className={`fixed inset-y-0 z-30 ${
          open ? "left-0 " : "-left-full"
        } flex h-screen w-2/3 flex-col overflow-y-auto bg-gold bg-gradient-to-b from-amber-300
        to-gold pl-4 pt-28 transition-all duration-300 ease-in-out md:w-1/3 lg:hidden`}
      >
        {/* first, as the menu can be longer than a phone's screen */}
        {showBooking && (
          <Link
            href="/#book"
            onClick={handleBook}
            className="mb-8 ml-3 mr-4 self-start rounded-full bg-lightBlack px-5 py-3 text-lg font-bold text-lightGold"
          >
            Book a free taster
          </Link>
        )}
        <Link
          href="/"
          className="home-mobile mb-10 px-3 font-heading text-3xl text-lightBlack hover:text-gray-600"
        >
          Home
        </Link>

        {mobileMenuItems}
      </nav>
      {/* drawer open overlay */}
      <button
        type="button"
        aria-label="button"
        onClick={handleClick}
        className={`hamburger-overlay fixed  z-[29] h-screen w-screen bg-black lg:hidden ${
          open ? "overflow-hidden opacity-70" : "invisible opacity-0"
        } transition-all duration-500`}
      />

      {/* desktop nav container */}
      <nav
        data-testid="desktop-nav"
        // from lg up: on a tablet the links don't fit beside the logo, so it has
        // the phone's menu
        className="absolute hidden w-full flex-row items-center justify-start
        bg-transparent pl-4 lg:z-30 lg:flex lg:h-28 xl:pl-8"
      >
        <Link
          href="/"
          className="home-desktop px-2 font-heading text-xl text-white hover:text-gray-600 xl:px-3 xl:text-2xl"
        >
          Home
        </Link>

        {desktopMenuItems}
        {showBooking && (
          <Link
            href="/#book"
            onClick={handleBook}
            className="ml-2 whitespace-nowrap rounded-full bg-lightGold px-4 py-2 text-sm font-bold text-black transition hover:bg-yellow-100 xl:ml-3 xl:px-5 xl:text-base"
          >
            Book a free taster
          </Link>
        )}
      </nav>
    </>
  );
}

Nav.defaultProps = {
  pathData: [],
};
