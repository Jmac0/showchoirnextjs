import { testApiHandler } from "next-test-api-route-handler";

import { resetSpamCounts } from "@/src/lib/helpers/formSpamCheck";
import bookTasterSession from "@/src/pages/api/mailchimp/bookTasterSession";

// Stand-in for the Contentful choir list the API checks the choir against
jest.mock("../../lib/contentfulClient", () => ({
  getChoirVenues: jest.fn().mockResolvedValue([
    { location: "Show Choir Banstead", order: 1 },
    { location: "Show Choir Cobham", order: 2 },
    { location: "Show Choir Dorking", order: 3 },
    { location: "Show Choir Leatherhead", order: 4 },
    { location: "Show Choir Walton on Thames", order: 5 },
    { location: "Show Choir West Byfleet", order: 6 },
    // A choir just added in Contentful, with no tag set up yet
    { location: "Show Choir Newtown", order: 7 },
  ]),
}));

// Stand-ins so a booking can go all the way through without touching
// Mailchimp or the database
jest.mock("@mailchimp/mailchimp_marketing", () => ({
  setConfig: jest.fn(),
  lists: {
    addListMember: jest.fn().mockResolvedValue({}),
    updateListMember: jest.fn().mockResolvedValue({}),
    updateListMemberTags: jest.fn().mockResolvedValue({}),
  },
}));
jest.mock("../../lib/dbConnect", () => jest.fn().mockResolvedValue(undefined));
jest.mock("../../lib/tasters", () => ({
  saveTasterBooking: jest.fn().mockResolvedValue(undefined),
}));
jest.mock("../../lib/mailchimp", () => ({
  choirInterestId: jest.fn().mockResolvedValue(undefined),
  contactId: (email: string) => `id-of-${email}`,
}));
jest.mock("../../lib/email/sendTasterBookingAlert", () => ({
  sendTasterBookingAlert: jest.fn().mockResolvedValue(undefined),
}));

jest.mock("../../lib/metaConversions", () => ({
  ...jest.requireActual("../../lib/metaConversions"),
  sendMetaEvent: jest.fn().mockResolvedValue(undefined),
}));

// What was sent to Mailchimp after booking a taster at this choir
async function memberSentToMailchimp(location: string, email: string) {
  // eslint-disable-next-line @typescript-eslint/no-var-requires, global-require
  const mailchimp = require("@mailchimp/mailchimp_marketing");
  mailchimp.lists.addListMember.mockClear();
  await testApiHandler({
    handler: bookTasterSession,
    test: async ({ fetch }) => {
      const res = await fetch({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: "John",
          lastName: "Smith",
          email,
          location,
          // long enough ago for the spam check to believe a person typed it
          elapsed_ms: 60000,
        }),
      });
      expect(res.status).toBe(200);
    },
  });
  return mailchimp.lists.addListMember.mock.calls[0][1];
}

describe("api/addProspectToMailchimp", () => {
  // The form allows so many bookings an hour from one address, and these tests
  // all come from the same one
  beforeEach(() => {
    resetSpamCounts();
  });

  it.each([
    ["Banstead", "Banstead Taster"],
    ["Cobham", "Cobham Taster"],
    ["Dorking", "Dorking Taster"],
    ["Leatherhead", "Leatherhead Taster"],
    ["Walton on Thames", "Walton Taster"],
    ["West Byfleet", "West Byfleet Taster"],
  ])("tags people who book a taster at %s", async (choir, tag) => {
    const member = await memberSentToMailchimp(
      choir,
      `${choir.replace(/ /g, ".").toLowerCase()}.booker@example.com`
    );
    expect(member.tags).toEqual([tag]);
  });

  it("still books a choir that has no tag set up, without a tag", async () => {
    const member = await memberSentToMailchimp(
      "Newtown",
      "newtown.booker@example.com"
    );
    expect(member.tags).toBeUndefined();
  });

  it("tells Meta about a booking only if they accepted cookies", async () => {
    // eslint-disable-next-line @typescript-eslint/no-var-requires, global-require
    const { sendMetaEvent } = require("../../lib/metaConversions");
    const book = (extra: object) =>
      testApiHandler({
        handler: bookTasterSession,
        test: async ({ fetch }) => {
          const res = await fetch({
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              firstName: "John",
              lastName: "Smith",
              email: "meta.booker@example.com",
              location: "Dorking",
              elapsed_ms: 60000,
              ...extra,
            }),
          });
          expect(res.status).toBe(200);
        },
      });

    sendMetaEvent.mockClear();
    await book({});
    expect(sendMetaEvent).not.toHaveBeenCalled();

    await book({ metaConsent: true, fbp: "fb.1.1.1" });
    expect(sendMetaEvent).toHaveBeenCalledWith(
      expect.objectContaining({
        eventName: "Lead",
        email: "meta.booker@example.com",
        attribution: expect.objectContaining({ fbp: "fb.1.1.1" }),
      })
    );
  });

  it(
    "GET: api/addProspectToMailchimp should return a 401 error with" +
      "method not supported if the request method is not POST ",
    async () => {
      await testApiHandler({
        handler: bookTasterSession,
        test: async ({ fetch }) => {
          const res = await fetch({
            method: "GET",
          });
          expect(res.status).toBe(401);
          const { message } = await res.json();
          expect(message).toMatch(/method is not supported/i);
        },
      });
    }
  );
  it(
    "POST: api/addProspectToMailchimp should return an error message" +
      " when an email with a .ru is posted",
    async () => {
      await testApiHandler({
        handler: bookTasterSession,
        test: async ({ fetch }) => {
          const res = await fetch({
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              firstName: "John",
              lastName: "Smith",
              email: "test@example.ru",
            }),
          });
          expect(res.status).toBe(400);
          const { message } = await res.json();
          expect(message).toMatch(/Please enter a valid email/i);
        },
      });
    }
  );

  it(
    "should return a 401 error message when the posed requests" +
      " firstName and lastName fields values are the same ",
    async () => {
      await testApiHandler({
        handler: bookTasterSession,
        test: async ({ fetch }) => {
          const res = await fetch({
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              firstName: "Test",
              lastName: "Test",
              email: "test@example.com",
            }),
          });
          expect(res.status).toBe(401);
          const { message } = await res.json();
          expect(message).toMatch(
            /first name must be different from last name/i
          );
        },
      });
    }
  );
});

describe("Bookings Mailchimp doesn't simply add", () => {
  /* eslint-disable @typescript-eslint/no-var-requires, global-require */
  const { lists } = require("@mailchimp/mailchimp_marketing");
  const { choirInterestId } = require("../../lib/mailchimp");
  const { saveTasterBooking } = require("../../lib/tasters");
  const {
    sendTasterBookingAlert,
  } = require("../../lib/email/sendTasterBookingAlert");
  const { sendMetaEvent } = require("../../lib/metaConversions");
  /* eslint-enable @typescript-eslint/no-var-requires, global-require */

  const mailchimpSays = (title: string, detail = "") =>
    lists.addListMember.mockRejectedValueOnce({
      response: { body: { title, detail } },
    });

  const book = () =>
    new Promise<{ status: number; message: string }>((resolve) => {
      testApiHandler({
        handler: bookTasterSession,
        test: async ({ fetch }) => {
          const res = await fetch({
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              firstName: "Jo",
              lastName: "Ng",
              email: "jo@example.com",
              location: "Dorking",
              elapsed_ms: 60000,
              metaConsent: true,
              fbp: "fb.1.1.1",
            }),
          });
          resolve({ status: res.status, message: (await res.json()).message });
        },
      });
    });

  beforeEach(() => {
    jest.clearAllMocks();
    resetSpamCounts();
    jest.spyOn(console, "error").mockImplementation(() => undefined);
  });
  afterEach(() => {
    // eslint-disable-next-line no-console
    (console.error as jest.Mock).mockRestore();
  });

  it("books someone already on the list, without changing whether they're subscribed", async () => {
    mailchimpSays("Member Exists");
    choirInterestId.mockResolvedValueOnce("dorking-group");

    expect(await book()).toEqual({
      status: 200,
      message: "Your session is booked 👍",
    });
    // Only the choir's group - no status, so an unsubscribe is respected
    expect(lists.updateListMember).toHaveBeenCalledWith(
      process.env.MAILCHIMP_LIST_ID,
      "id-of-jo@example.com",
      { interests: { "dorking-group": true } }
    );
    expect(lists.updateListMemberTags).toHaveBeenCalledWith(
      process.env.MAILCHIMP_LIST_ID,
      "id-of-jo@example.com",
      { tags: [{ name: "Dorking Taster", status: "active" }] }
    );
    expect(sendTasterBookingAlert).toHaveBeenCalledWith(
      expect.objectContaining({ location: "Dorking", alreadyOnList: true })
    );
    // Not a new lead
    expect(sendMetaEvent).not.toHaveBeenCalled();
  });

  it("keeps the booking when Mailchimp is down", async () => {
    lists.addListMember.mockRejectedValueOnce(new Error("no answer"));
    expect((await book()).status).toBe(200);
    expect(sendTasterBookingAlert).toHaveBeenCalledWith(
      expect.objectContaining({ alreadyOnList: false })
    );
  });

  it("only says sorry when the booking was recorded nowhere", async () => {
    lists.addListMember.mockRejectedValue(new Error("no answer"));
    sendTasterBookingAlert.mockRejectedValue(new Error("no email"));
    // still saved in the database
    expect((await book()).status).toBe(200);

    saveTasterBooking.mockRejectedValueOnce(new Error("no database"));
    const lost = await book();
    expect(lost.status).toBe(500);
    expect(lost.message).toMatch(/couldn't book/i);

    lists.addListMember.mockResolvedValue({});
    sendTasterBookingAlert.mockResolvedValue(undefined);
  });

  it("asks them to correct an email address Mailchimp refuses", async () => {
    mailchimpSays("Invalid Resource", "Please provide a valid email address.");
    expect(await book()).toEqual({
      status: 400,
      message: "Please provide a valid email address.",
    });
    expect(sendTasterBookingAlert).not.toHaveBeenCalled();
  });

  it("doesn't send the admin an email for an ordinary new booking", async () => {
    expect((await book()).status).toBe(200);
    expect(sendTasterBookingAlert).not.toHaveBeenCalled();
  });
});
