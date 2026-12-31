import type { NextApiRequest, NextApiResponse } from "next";
import crypto from "node:crypto";

import { getChoirVenues } from "@/src/lib/contentfulClient";
import { sendTasterBookingAlert } from "@/src/lib/email/sendTasterBookingAlert";
import { rejectSpam } from "@/src/lib/helpers/formSpamCheck";
import { MAX_NAME_LENGTH } from "@/src/lib/helpers/formSpamShared";
import { validateFormData } from "@/src/lib/helpers/validateFormData";
import {
  attributionFromRequest,
  sendMetaEvent,
} from "@/src/lib/metaConversions";
import { choirNames } from "@/src/lib/venues";

// eslint-disable-next-line @typescript-eslint/no-var-requires
const mailchimp = require("@mailchimp/mailchimp_marketing");

const listId = process.env.MAILCHIMP_LIST_ID;
const SUCCESS_MESSAGE = "Your session is booked 👍";

// A tag on everyone who books a taster, so each choir's bookers can be picked
// out in Mailchimp and sent that choir's emails. Choir names as in lib/venues.ts
// choirName. A new choir needs adding here (and its tag creating in Mailchimp);
// until then its bookings still go through, just without a tag.
const TASTER_TAGS: Record<string, string> = {
  Banstead: "Banstead Taster",
  Cobham: "Cobham Taster",
  Dorking: "Dorking Taster",
  Leatherhead: "Leatherhead Taster",
  "Walton on Thames": "Walton Taster",
  "West Byfleet": "West Byfleet Taster",
};
// const abstractKey = process.env.ABSTRACT_API_KEY;
mailchimp.setConfig({
  apiKey: process.env.MAILCHIMP_API,
  server: process.env.MAILCHIMP_SERVER_PREFIX,
});

// find the interest (Mailchimp calls list "groups" interests) whose
// name matches the location the user picked, searching across all
// interest categories on the list
async function findLocationInterestId(
  location: string
): Promise<string | undefined> {
  const { categories } = await mailchimp.lists.getListInterestCategories(
    listId
  );
  // eslint-disable-next-line no-restricted-syntax
  for (const category of categories) {
    // eslint-disable-next-line no-await-in-loop
    const { interests } = await mailchimp.lists.listInterestCategoryInterests(
      listId,
      category.id
    );
    const match = interests.find(
      (interest: { id: string; name: string }) =>
        interest.name.toLowerCase() === location.toLowerCase()
    );
    if (match) return match.id;
  }
  return undefined;
}

// Mailchimp finds a contact by the MD5 of their lower-case email
const contactId = (email: string) =>
  crypto.createHash("md5").update(email.toLowerCase().trim()).digest("hex");

type MailchimpError = {
  response?: { body?: { title?: string; detail?: string } };
};

// Someone already on the Prospects list (they've booked before, or used to be
// a member) books again: add this choir's group and tag. Their status isn't
// touched, so anyone who unsubscribed stays unsubscribed.
async function addChoirToContact(
  email: string,
  location: string,
  interestId?: string
) {
  if (interestId) {
    await mailchimp.lists.updateListMember(listId, contactId(email), {
      interests: { [interestId]: true },
    });
  }
  if (TASTER_TAGS[location]) {
    await mailchimp.lists.updateListMemberTags(listId, contactId(email), {
      tags: [{ name: TASTER_TAGS[location], status: "active" }],
    });
  }
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  const { email, firstName, lastName, location } = req.body;

  // The choirs they can pick: the same Contentful list as the dropdown, so a
  // new choir added in Contentful can be booked straight away
  let validLocations: string[];
  try {
    validLocations = choirNames(await getChoirVenues());
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(err);
    res.status(500).json({ message: "There seems to be a technical problem!" });
    return;
  }

  // validate form data
  const validationResponse = validateFormData({
    method: req.method,
    firstName,
    lastName,
    email,
    location: location ?? "",
    validLocations,
    res,
  });
  if (validationResponse !== null) {
    return; // validationResponse already handled the response
  }

  // hidden "company" field (honeypot), fill-in time, links and sends per
  // address - bots get the normal "booked" reply so they learn nothing
  if (
    rejectSpam({
      req,
      res,
      form: "taster",
      texts: [firstName, lastName],
      successMessage: SUCCESS_MESSAGE,
    })
  ) {
    return;
  }

  // a request sent straight to the API skips the form's own checks
  if (
    typeof firstName !== "string" ||
    typeof lastName !== "string" ||
    typeof email !== "string" ||
    firstName.length > MAX_NAME_LENGTH ||
    lastName.length > MAX_NAME_LENGTH
  ) {
    res.status(400).json({ message: "Please check your details" });
    return;
  }

  // The Prospects audience's group for the choir they picked
  const locationInterestId = await findLocationInterestId(location).catch(
    () => undefined
  );

  // If all OK, add to the prospects' list
  let alreadyOnList = false;
  try {
    await mailchimp.lists.addListMember(listId, {
      email_address: email,
      status: "subscribed",
      merge_fields: {
        FNAME: firstName,
        LNAME: lastName,
      },
      ...(locationInterestId && {
        interests: { [locationInterestId]: true },
      }),
      ...(TASTER_TAGS[location] && { tags: [TASTER_TAGS[location]] }),
    });
    // A new booking: tell Meta, if they accepted cookies on the website
    const attribution = attributionFromRequest(req);
    if (attribution) {
      await sendMetaEvent({ eventName: "Lead", email, attribution });
    }
    res.status(200).json({ message: SUCCESS_MESSAGE });
    return;
  } catch (err) {
    // response may be missing entirely (e.g. network error, bad Mailchimp
    // config) rather than a normal HTTP error
    const { title, detail } = (err as MailchimpError).response?.body ?? {};
    // Mailchimp doesn't believe the email address: they can correct it
    if (title === "Invalid Resource") {
      res.status(400).json({ message: detail || "Please check your details" });
      return;
    }
    alreadyOnList = title === "Member Exists";
    if (!alreadyOnList) {
      // eslint-disable-next-line no-console
      console.error(
        "💥 Mailchimp couldn't add a taster booking:",
        title || (err as Error).message
      );
    }
  }

  // Booking again is fine, and a Mailchimp problem mustn't lose a booking:
  // tell the admin, so somebody knows they're coming
  let alreadyUpdated = false;
  if (alreadyOnList) {
    try {
      await addChoirToContact(email, location, locationInterestId);
      alreadyUpdated = true;
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error(
        "💥 Mailchimp couldn't update a repeat booking:",
        (err as MailchimpError).response?.body?.title || (err as Error).message
      );
    }
  }
  // There's no database here yet, so this email (or Mailchimp, above) is the
  // only record of the booking
  let recorded = alreadyUpdated;
  try {
    await sendTasterBookingAlert({
      firstName,
      lastName,
      email,
      location,
      alreadyOnList,
    });
    recorded = true;
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error("💥 Taster booking alert failed:", (err as Error).message);
  }

  if (recorded) {
    res.status(200).json({ message: SUCCESS_MESSAGE });
    return;
  }
  // Nobody would know about it, so don't say it's booked
  res.status(500).json({
    message:
      "Sorry, we couldn't book your session. Please try again, or call Angela on 07957 928099.",
  });
}
