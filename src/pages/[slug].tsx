import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import { GetStaticPropsContext } from "next";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import { Nav } from "@/src/components/Navigation/Nav";
import { PageMeta } from "@/src/components/PageMeta";
import {
  CONTENTFUL_REVALIDATE_SECONDS,
  getPageData,
  getVenueData,
} from "@/src/lib/contentfulClient";
import {
  belowTitleFormatOptions,
  inlineFormatOptions,
} from "@/src/lib/contentfulFormatOptions";
import { leaderFaqs } from "@/src/lib/leaderFaqs";
import { withoutUndefined } from "@/src/lib/staticProps";
import { richTextLines } from "@/src/lib/structuredData";
import styles from "@/src/styles/stage.module.css";

import angelaImage from "../../public/angela-nork.jpg";
import fringeStepsImage from "../../public/fringe-steps.jpg";
import { AboutComponentContainer } from "../components/AboutComponentContainer";
import Footer from "../components/Footer";
import BookTasterFrom from "../components/forms/BookTasterForm";
import BookTasterPopUpForm from "../components/forms/BookTasterPopUpForm";
import ContactForm from "../components/forms/ContactForm";
import LeaderApplicationForm from "../components/forms/LeaderApplicationForm";
import { HeroVideo } from "../components/HeroVideo";
import Logo from "../components/Logo";
import { MembershipOptionsContainer } from "../components/MembershipOptionsContainer";
import QuestionAndAnswer from "../components/QuestionAndAnswer";
import { PhoneBookBar, ScrollingBanner } from "../components/StageElements";
import TasterPageQuestions from "../components/TasterPageQuestions";
import TasterPageWelcome from "../components/TasterPageWelcome";
import VenueCardContainer from "../components/VenueCardContainer";
import {
  ContentBlocksType,
  ContentfulImageType,
  PathDataType,
  VenueType,
} from "../types/types";

// per-page meta descriptions, keyed by the CMS "title" field, so each
// page targets its own keywords instead of sharing one generic line
const pageDescriptions: Record<string, string> = {
  "About Show Choir Surrey":
    "Learn about Show Choir Surrey, a friendly no audition musical theatre choir welcoming singers of all abilities across Surrey.",
  "Join Us - No Auditions Needed!":
    "Join Show Choir Surrey today - a no audition musical theatre choir with rehearsals in Banstead, Leatherhead, Dorking, Cobham, West Byfleet and Walton-on-Thames. Book your free taster session.",
  "Our Choirs - Across Surrey":
    "Find your local Show Choir Surrey rehearsal in Banstead, Leatherhead, Dorking, Cobham, West Byfleet or Walton-on-Thames.",
  Contact:
    "Get in touch with Show Choir Surrey to find out more about our no audition musical theatre choir.",
  // the FAQs page
  "Get the feel good factor!":
    "Joining Show Choir Surrey: no auditions, no singing on your own, no sheet music. A friendly musical theatre choir - try a free taster.",
  // (the Contentful title has a trailing space - looked up trimmed below)
  "Work with Us":
    "Lead a Show Choir! We are looking for enthusiastic musical theatre choir leaders in Surrey. See the pay, the perks and how to apply.",
};
const defaultDescription = "Show Choir Surrey's premier musical theatre choir";

type Props = {
  pathData: {
    slug: string;
    displayText: string;
    order: number;
  }[];
  // eslint-disable-next-line react/require-default-props
  currentPage?: {
    title?: string;
    content: ContentBlocksType;
    mainImage: ContentfulImageType;
    heroTextOne: ContentBlocksType;
    contentOne: string;
    contentTwo: string;
  };
  venues: VenueType[];
  slug: string;
};

export default function Slug({ currentPage, pathData, venues, slug }: Props) {
  // Add back in to destructured currentPage flexiInfo, monthlyInfo
  // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
  if (!currentPage) throw new Error("No page data found at build time!");
  const { title, content, contentOne, contentTwo, heroTextOne, mainImage } =
    currentPage;
  const description =
    (title && pageDescriptions[title.trim()]) || defaultDescription;

  const [isBookingOpen, setIsBookingOpen] = useState(false);
  // Contentful's rich text turned into page text while the page is built, so
  // search engines and AI tools (which mostly don't run JavaScript) see it.
  // The Our Choirs intro sits inside a heading, where paragraphs aren't
  // allowed, so its paragraphs come out as plain lines instead
  // nothing at all (not an empty heading) when the field is blank
  const bodyTxt = richTextLines(content).length
    ? documentToReactComponents(content, inlineFormatOptions)
    : null;
  // (shown on the About page, under its own h1 title)
  const heroTxtOne = documentToReactComponents(
    heroTextOne,
    belowTitleFormatOptions
  );
  return (
    <div className="m-0 flex h-screen w-full flex-col">
      <PageMeta
        title={title ?? ""}
        description={description}
        path={`/${slug}`}
      />
      <Logo color="gold" />
      <Nav pathData={pathData} />
      {title === "Get the feel good factor!" && (
        <span className="">
          <HeroVideo
            videoUrl="/hero.mp4"
            heroTxt={heroTextOne}
            subTxt={contentOne}
            isBookingOpen={isBookingOpen}
            setIsBookingOpen={setIsBookingOpen}
            venues={venues}
          />
          {/* overflow-x-clip: the tilted banner would otherwise let the page
              slide sideways on a phone. Outside the hero, whose top is pulled
              up behind the menu */}
          <div className="w-full overflow-x-clip">
            <ScrollingBanner />
            <TasterPageWelcome />
            <TasterPageQuestions />
            <section
              id="book"
              className={`${styles.spotlight} relative scroll-mt-4 overflow-hidden px-4 pb-16 pt-20 md:px-10`}
            >
              <span
                className={`${styles.star} left-[8%] top-[2%] h-8 w-8 md:top-[6%] md:h-12 md:w-12`}
              />
              <span
                className={`${styles.star} right-[8%] top-[2%] h-6 w-6 [animation-delay:-1.3s] md:top-[12%] md:h-10 md:w-10`}
              />
              <div className="mx-auto flex max-w-2xl flex-col items-center">
                <h2
                  className={`${styles.display} ${styles.sectionTitle} mb-4 text-center`}
                >
                  <span className={styles.goldText}>
                    Start making musical memories
                  </span>
                </h2>
                <p className="mb-8 text-center text-xl text-white">
                  If you have any questions just give me a call or{" "}
                  <Link
                    className="underline hover:text-lightGold"
                    href="/contact"
                  >
                    contact us
                  </Link>{" "}
                  - if you are ready fill out the form, come along & start
                  making some musical memories!
                </p>
                <BookTasterFrom venues={venues} />
              </div>
            </section>
          </div>
          <PhoneBookBar />
        </span>
      )}
      <main className="mb-0 mt-16 flex w-full flex-col items-center bg-transparent md:mt-2 ">
        {/* Component to display about page information */}

        {title === "About Show Choir Surrey" && (
          <AboutComponentContainer
            title={title}
            mainImage={mainImage}
            heroTextOne={heroTxtOne}
            whatToExpectTxt={contentOne}
            feelGoodFactorTxt={contentTwo}
          />
        )}

        {/* component displaying membership option boxes */}
        {title === "Join Us - No Auditions Needed!" && (
          <>
            {/* Poster lettering in moving gold, like "Find your sparkle!" */}
            <h1
              className={`${styles.display} ${styles.sectionTitle} ${styles.goldText} mx-auto mb-7 mt-10 max-w-4xl px-4 py-6 text-center md:mt-16`}
            >
              {title}
            </h1>

            <section className="relative h-[500px] w-full  md:w-full ">
              {/* z-10: above the photo, but below the menu drawer (Nav z-30).
                  The pop-up form inside is rendered into <body>, so it's
                  still on top of everything */}
              <span className="absolute bottom-40 left-0 z-10 flex w-full flex-col items-center justify-center  ">
                {/* The menu's script font (Courgette), in moving gold */}
                <h1
                  className={`${styles.goldText} mb-6 w-full px-4 py-2 text-center font-heading text-[2.4rem] leading-tight md:text-[3.6rem]`}
                >
                  Your Musical Journey
                  <br />
                  Starts Here!
                </h1>
                <BookTasterPopUpForm
                  isBookingOpen={isBookingOpen}
                  setIsBookingOpen={setIsBookingOpen}
                  venues={venues}
                />
              </span>
              <Image
                className="rounded-3xl object-cover opacity-40"
                fill
                priority
                alt="Show Choir members with their hands in the air on the steps of a venue at the Edinburgh Fringe"
                src={fringeStepsImage}
              />
            </section>

            <MembershipOptionsContainer
              flexiInfo={contentOne}
              monthlyInfo={contentTwo}
            />
          </>
        )}

        {/* Component to display cards containing choir venue information */}
        {title === "Our Choirs - Across Surrey" && (
          <>
            <section
              className={`${styles.spotlight} flex flex-col items-center px-4 pb-4 pt-24 text-center md:pt-28`}
            >
              <h1
                className={`${styles.display} ${styles.sectionTitle} ${styles.goldText} mb-6`}
              >
                {title}
              </h1>
              <p className="mb-6 max-w-3xl text-xl text-gray-100">
                You are welcome to come along for a FREE taster at any of our
                choirs in Surrey: Banstead, Leatherhead, Dorking, Cobham, West
                Byfleet & Walton-on-Thames. All you need is a bottle of water, a
                love of singing, and a sense of humour!
              </p>
              <BookTasterPopUpForm
                isBookingOpen={isBookingOpen}
                setIsBookingOpen={setIsBookingOpen}
                venues={venues}
              />
            </section>
            <VenueCardContainer bodyTxt={bodyTxt} venueData={venues} />
          </>
        )}

        {/* trim(): the Contentful title has a trailing space */}
        {title?.trim() === "Work with Us" && (
          // side padding so nothing sits hard against the screen edge
          <section className="w-full px-4 md:px-10 lg:px-16">
            <h1>{title}</h1>
            <p>{contentOne}</p>
            {/* FAQs on the left, Angela on the right from md up; on phones
                the photo goes above the FAQs (column reversed) */}
            <div className="mt-8 flex w-full flex-col-reverse gap-8 md:flex-row md:items-start">
              <div className="flex w-full flex-col md:w-1/2">
                {leaderFaqs.map(({ question, answer }) => (
                  <QuestionAndAnswer
                    key={question}
                    question={question}
                    answer={answer}
                  />
                ))}
              </div>
              <div className="flex w-full justify-center md:w-1/2">
                <Image
                  className="h-auto w-full max-w-sm rounded-md ring-2 ring-lightGold md:max-w-md"
                  src={angelaImage}
                  alt="Angela, Show Choir leader"
                  sizes="(min-width: 768px) 448px, 384px"
                />
              </div>
            </div>
            <div className="mb-12 mt-8 flex w-full">
              <LeaderApplicationForm />
            </div>
          </section>
        )}

        {title === "Contact" && (
          <div className="mb-12 mt-8 flex h-full w-11/12 md:w-2/3 2xl:w-1/3 ">
            <ContactForm />
          </div>
        )}
      </main>
      <Footer pathData={pathData} />
    </div>
  );
}

Slug.defaultProps = {
  currentPage: {},
};

export async function getStaticPaths() {
  const response = await getPageData();
  const { items } = response;
  const paths = items.map((item: { fields: { slug: string } }) => ({
    params: { slug: item.fields.slug },
  }));
  return {
    paths,
    fallback: true,
  };
}

export async function getStaticProps({ params }: GetStaticPropsContext) {
  // gets all static page data from Contentful
  const res = await getPageData();
  // Get venue data separately, to keep Contentful easy to manage
  const venueResponse = await getVenueData();
  const venues = venueResponse.items.map((venue) => ({
    location: venue.fields.location,
    address: venue.fields.address,
    choirDayOfWeek: venue.fields.choirDayOfWeek,
    googleMap: venue.fields.googleMap,
    order: venue.fields.order,
    time: venue.fields.time,
    parking: venue.fields.parking,
    slug: venue.fields.slug,
  }));
  const { items } = res;
  const pathData = items.map((item: PathDataType) => ({
    slug: item.fields.slug,
    displayText: item.fields.displayText,
    order: item.fields.order,
  }));
  const match = items.find(
    (item: { fields: { slug: string } }) => item.fields.slug === params?.slug
  );
  // the current page to build from the api data & slug. A page removed from
  // Contentful shows the "not found" page on its next rebuild instead of
  // failing
  if (!match) {
    return { notFound: true, revalidate: CONTENTFUL_REVALIDATE_SECONDS };
  }
  const currentPage = match.fields;
  return {
    props: withoutUndefined({
      currentPage,
      pathData,
      venues,
      slug: params?.slug as string,
    }),
    revalidate: CONTENTFUL_REVALIDATE_SECONDS,
  };
}
