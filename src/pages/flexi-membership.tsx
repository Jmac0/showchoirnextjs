import Head from "next/head";
import { useRouter } from "next/router";
import { useEffect } from "react";
import Logo from "src/components/Logo";

import type { NewMemberFormData } from "@/src/components/forms/NewMemberSignupForm";
import { NewMemberSignUpForm } from "@/src/components/forms/NewMemberSignupForm";
import { Nav } from "@/src/components/Navigation/Nav";
import {
  CONTENTFUL_REVALIDATE_SECONDS,
  getChoirVenues,
  getPageData,
} from "@/src/lib/contentfulClient";
import { adTrackingFields } from "@/src/lib/cookieConsent";
import { ChoirVenue } from "@/src/lib/venues";
import { countEvent } from "@/src/lib/visitorStats";

import Footer from "../components/Footer";
import useHttp from "../hooks/useHttp";
import type { PageItemType } from "../types/types";

/* Next js page with the Flexi sign-up form, which redirects the new member to Stripe to pay. */
export default function FlexiMembership({
  pathData,
  venues,
}: PageItemType & { venues: ChoirVenue[] }) {
  const router = useRouter();
  const {
    loading,
    message,
    sendRequest,
    setLoading,
    showUserMessage,
    setMessage,
    responseData,
    isErrorMessage,
  } = useHttp({
    url: `/api/stripe/checkout_flexi`,
    method: "POST",
    withCredentials: false,
  });
  const submitForm = async (data: NewMemberFormData): Promise<void> => {
    setLoading(true);
    // Their cookie choice, so a join can be told to Meta if they said yes
    await sendRequest({ ...data, ...adTrackingFields() });
  };
  // send user to the stripe payment page
  useEffect(() => {
    // check the response and redirect to the stripe payment page
    if (responseData?.sessionUrl) {
      setMessage("Redirecting");
      countEvent("Join started", { membership: "Flexi" });
      router.push(responseData.sessionUrl);
    }
  }, [responseData, router, setMessage]);

  return (
    <div className="flex h-screen flex-col">
      <Head>
        <title>Join Show Choir</title>
        <meta
          name="Join Show Choir"
          content="Show Choir Surrey's premier musical theatre choir"
        />
        <link rel="icon" href="/favicon.ico" />
      </Head>
      <Logo color="gold" />

      <Nav pathData={pathData} />

      <main className="flex w-screen flex-col items-center bg-transparent p-3 md:mt-20 ">
        <header className="mb-10">
          <h1>Flexi Membership</h1>
        </header>

        <NewMemberSignUpForm
          loading={loading}
          submitForm={submitForm}
          message={message}
          isErrorMessage={isErrorMessage}
          showUserMessage={showUserMessage}
          showFlexiOptions
          venues={venues}
        />
      </main>
      <Footer pathData={pathData} />
    </div>
  );
}

export async function getStaticProps() {
  /* get paths for each page from Contentful */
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

  // The choirs for "Choose a choir", from Contentful
  const venues = await getChoirVenues();

  return {
    props: { pathData, venues },
    revalidate: CONTENTFUL_REVALIDATE_SECONDS,
  };
}
