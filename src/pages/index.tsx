import { documentToReactComponents } from "@contentful/rich-text-react-renderer";
import { BLOCKS } from "@contentful/rich-text-types";
import Head from "next/head";

import heroImage from "@/public/oklahoma.jpg";
import { Hero } from "@/src/components/Hero";
import { jsonLdScript } from "@/src/components/JsonLd";
import { Nav } from "@/src/components/Navigation/Nav";
import { PageMeta } from "@/src/components/PageMeta";
import { RaveReviews } from "@/src/components/RaveReviews";
import { PhoneBookBar } from "@/src/components/StageElements";
import {
  CONTENTFUL_REVALIDATE_SECONDS,
  getHomePageData,
  getPageData,
  getVenueData,
} from "@/src/lib/contentfulClient";
import { formatOptions } from "@/src/lib/contentfulFormatOptions";
import { withoutUndefined } from "@/src/lib/staticProps";
import { organizationJsonLd } from "@/src/lib/structuredData";
import { oneQuotePerChoir, Testimonial } from "@/src/lib/testimonials";
import { choirNames, listOfTowns } from "@/src/lib/venues";
import styles from "@/src/styles/stage.module.css";

import FeatureBar from "../components/FeatureBar";
import Footer from "../components/Footer";
import MemberBenefits from "../components/MemberBenefits";
import { extractListItemsFromContentful } from "../lib/helpers/extractListItemsFromContent";
import { FeatureDataType, VenueType } from "../types/types";

// A Heading 1 typed in Contentful's welcome ("Welcome to Show Choir Surrey")
// comes out as an h2 that looks the same: the hero's "Find your sparkle!" is
// the page's one main heading
const greetingFormatOptions = {
  renderNode: {
    ...formatOptions.renderNode,
    [BLOCKS.HEADING_1]: (_node: unknown, children: React.ReactNode) => (
      <h2 className={styles.h1Look}>{children}</h2>
    ),
  },
};

type Props = {
  title: string;
  heroTextOne: { data: object; content: []; nodeType: BLOCKS.DOCUMENT };
  memberBenefits: { data: object; content: []; nodeType: BLOCKS.DOCUMENT };
  featureData: FeatureDataType;
  pathData: [{ slug: string; displayText: string; order: number }];
  heroList: { data: object; content: []; nodeType: BLOCKS.DOCUMENT };
  venues: VenueType[];
  testimonials: Testimonial[];
};
export default function Home({
  heroTextOne,
  featureData,
  title,
  pathData,
  memberBenefits,
  heroList,
  venues,
  testimonials,
}: Props) {
  // Contentful's rich text turned into page text while the page is built, so
  // it's in the HTML that search engines and AI tools read (most of them don't
  // run JavaScript, so text added later in the browser is invisible to them)
  const heroTxtGreeting = documentToReactComponents(
    heroTextOne,
    greetingFormatOptions
  );
  const memberBenefitsTxt = documentToReactComponents(
    memberBenefits,
    formatOptions
  ) as [];
  const heroListArray = extractListItemsFromContentful(
    documentToReactComponents(heroList, formatOptions) as []
  );

  return (
    <div className="flex flex-col overflow-x-hidden bg-black">
      {/* the towns come from Contentful, so a new choir is included
          automatically. Kept to about 155 characters, the most Google shows */}
      <PageMeta
        title={title}
        description={`A friendly, no audition musical theatre choir in Surrey, rehearsing in ${listOfTowns(
          choirNames(venues)
        )}. Book a free taster!`}
        path="/"
      />
      <Head>
        <link rel="icon" href="/favicon.ico" />
        {/* structured data - tells search engines and AI tools this is one
         choir with groups in several Surrey towns, each with its own page */}
        {jsonLdScript(organizationJsonLd(venues))}
      </Head>
      <section className="flex flex-col">
        <Hero
          bgImage={heroImage}
          heroTextGreeting={heroTxtGreeting}
          heroListItems={heroListArray}
          venues={venues}
        />
        <Nav pathData={pathData} />
      </section>
      <RaveReviews />
      <FeatureBar featureData={featureData} />
      <MemberBenefits
        content={memberBenefitsTxt}
        venues={venues}
        testimonials={testimonials}
      />
      <Footer pathData={pathData} />
      <PhoneBookBar />
    </div>
  );
}

export async function getStaticProps() {
  const homepageData = await getHomePageData();
  const {
    fields: {
      title,
      contentOne,
      contentTwo,
      contentThree,
      contentOneImage,
      contentTwoImage,
      contentThreeImage,
      memberBenefits,
      heroList,
      heroTextOne,
    },
  } = homepageData;
  // Add feature data strings into an array for easy mapping
  const featureData = [
    {
      text: contentOne,
      image: `https:${contentOneImage.fields.file.url}`,
      imageDescription: contentOneImage.fields.description,
    },
    {
      text: contentTwo,
      image: `https:${contentTwoImage.fields.file.url}`,
      imageDescription: contentTwoImage.fields.description,
    },
    {
      text: contentThree,
      image: `https:${contentThreeImage.fields.file.url}`,
      imageDescription: contentThreeImage.fields.description,
    },
  ];

  /* get paths for each page from contentful */
  const res = await getPageData();
  const { items } = res;
  const pathData = items.map(
    (item: {
      fields: { slug: string; displayText: string; order: number };
    }) => ({
      slug: item.fields.slug,
      displayText: item.fields.displayText,
      order: item.fields.order,
    })
  );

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

  return {
    props: withoutUndefined({
      title,
      pathData,
      featureData,
      memberBenefits,
      heroList,
      heroTextOne,
      venues,
      testimonials: oneQuotePerChoir(
        venueResponse.items.map((venue) => venue.fields)
      ),
    }),
    revalidate: CONTENTFUL_REVALIDATE_SECONDS,
  };
}
