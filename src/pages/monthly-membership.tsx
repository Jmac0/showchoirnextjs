import { useRouter } from "next/router";
import { useEffect } from "react";
import Logo from "src/components/Logo";

import type { NewMemberFormData } from "@/src/components/forms/NewMemberSignupForm";
import { NewMemberSignUpForm } from "@/src/components/forms/NewMemberSignupForm";
import { Nav } from "@/src/components/Navigation/Nav";
import { PageMeta } from "@/src/components/PageMeta";
import {
  CONTENTFUL_REVALIDATE_SECONDS,
  getChoirVenues,
  getPageData,
} from "@/src/lib/contentfulClient";
import { adTrackingFields } from "@/src/lib/cookieConsent";
import { membershipPrices } from "@/src/lib/membershipPrices";
import { choirNames, ChoirVenue } from "@/src/lib/venues";
import { countEvent } from "@/src/lib/visitorStats";
import styles from "@/src/styles/stage.module.css";

import Footer from "../components/Footer";
import useHttp from "../hooks/useHttp";
import type { PageItemType } from "../types/types";

/* Next js page that renders a form to setup a monthly subscription and redirects the user to the Go Cardless sign up page. */
export default function MonthlyMembership({
  pathData,
  venues,
  monthlyPrice,
}: PageItemType & { venues: ChoirVenue[]; monthlyPrice: number }) {
  const router = useRouter();
  const {
    loading,
    message,
    sendRequest,
    showUserMessage,
    setMessage,
    responseData,
    isErrorMessage,
    setIsErrorMessage,
  } = useHttp({
    // Saves them and returns the link to GoCardless's Direct Debit form
    url: "/api/gocardless/mandateflow",
    method: "POST",
    withCredentials: false,
  });
  const submitForm = async (data: NewMemberFormData): Promise<void> => {
    // Their cookie choice, so a join can be told to Meta if they said yes
    await sendRequest({ ...data, ...adTrackingFields() });
  };
  // A flyer's QR code can link here with the offer code (and choir) filled
  // in: /monthly-membership?code=XXXX&choir=Walton%20on%20Thames
  const { code, choir } = router.query;
  const defaultValues = {
    ...(typeof code === "string" && { offerCode: code }),
    ...(typeof choir === "string" &&
      choirNames(venues).includes(choir) && { homeChoir: choir }),
  };

  // send user to the redirect url from gocardless
  useEffect(() => {
    const redirectUser = async () => {
      if (responseData && responseData.authorisation_url) {
        setMessage("Redirecting");
        countEvent("Join started", { membership: "Monthly" });
        await router.push(responseData.authorisation_url);
      }
    };
    if (responseData?.authorisation_url) {
      redirectUser();
    }
    // eslint disable next-line/exhaustive/deps
  }, [
    responseData?.authorisation_url,
    responseData,
    router,
    setIsErrorMessage,
    setMessage,
  ]);

  return (
    <div className="flex h-screen flex-col">
      <PageMeta
        title="Join Show Choir | Monthly Membership"
        description={`Join Show Choir Surrey for £${monthlyPrice} a month by Direct Debit. Sing at any of our choirs, any week. No auditions, no tie-in, cancel any time.`}
        path="/monthly-membership"
      />
      <Logo color="gold" />

      <Nav pathData={pathData} />

      <main className="mb-0 mt-16 flex w-full flex-col items-center bg-transparent md:mt-2">
        <header className="flex w-full flex-col items-center px-4 text-center">
          <h1>Monthly Membership</h1>
          {/* what they're signing up to, on the gold ticket used for prices */}
          <div
            className={`${styles.ticket} mt-4 w-full max-w-xl px-7 py-3 text-black`}
          >
            <div className="border-y-2 border-dashed border-black/40 py-3">
              <p
                className={`${styles.display} m-0 text-3xl text-black md:text-4xl`}
              >
                £{monthlyPrice} a month
              </p>
              <p className="m-0 mt-1 text-sm font-bold leading-snug text-black md:text-base">
                Any of our choirs, any week. No tie-in, cancel any time.
              </p>
            </div>
          </div>
        </header>

        {/* Remade once the link's ?code= can be read (after the page loads),
            so the form starts with it filled in */}
        <NewMemberSignUpForm
          key={router.isReady ? "ready" : "loading"}
          defaultValues={defaultValues}
          showOfferCode
          loading={loading}
          submitForm={submitForm}
          message={message}
          isErrorMessage={isErrorMessage}
          showUserMessage={showUserMessage}
          showFlexiOptions={false}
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
    props: {
      pathData,
      venues,
      monthlyPrice: membershipPrices().monthlyPrice,
    },
    revalidate: CONTENTFUL_REVALIDATE_SECONDS,
  };
}
