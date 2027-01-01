import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { rest } from "msw";

import BookTasterForm from "@/src/components/forms/BookTasterForm";
import { server } from "@/src/mocks/server";
import { mockVenues } from "@/src/mocks/venues";
/// some comment about this
describe("Book Taster Form Component", () => {
  it("should render all form elements", () => {
    render(<BookTasterForm venues={mockVenues} />);
    // find 3 text inputs
    expect(screen.getByLabelText(/^first name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^last name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^email/i)).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: /choose a choir/i })
    ).toBeInTheDocument();

    // find button
    expect(screen.getByRole("button", { name: /^book/i })).toBeInTheDocument();
  });

  it("should display a success message when the user submits a valid form", async () => {
    render(<BookTasterForm venues={mockVenues} />);
    const user = userEvent.setup();
    const submitButton = screen.getByRole("button", { name: /^book/i });

    const firstNameInput = screen.getByLabelText(/^first name/i);
    const lastNameInput = screen.getByLabelText(/^last name/i);
    const emailInput = screen.getByLabelText(/^email/i);
    // const optionInput = screen.getByLabelText(/^location/i);
    const dropdown = screen.getByLabelText("Location *");

    await user.type(firstNameInput, "John");

    await user.type(lastNameInput, "Smith");
    await user.type(emailInput, "john@example.com");
    await user.selectOptions(dropdown, ["Banstead"]);
    await user.click(submitButton);

    // the "you're booked" panel takes the form's place
    await screen.findByRole("heading", { name: /see you at show choir/i });
    const alert = screen.getByText("Your mock session is booked");
    expect(alert).toBeInTheDocument();
    expect(alert).toHaveClass("border-green-600 bg-green-300 text-green-600");
  });
});

it(
  "displays validation errors when the submit button is clicked without" +
    "user input",
  async () => {
    render(<BookTasterForm venues={mockVenues} />);
    const user = userEvent.setup();
    const submitButton = screen.getByRole("button", { name: /^book/i });

    await user.click(submitButton);

    // find 4 alert messages
    const firstNameAlert = await screen.findByText(
      /Please enter your first name/i
    );
    const lastNameAlert = await screen.findByText(
      /Please enter your last name/i
    );
    const emailAlert = await screen.findByText(/Please enter your email/i);
    const locationAlert = await screen.findByText(/Please choose a choir/i);
    expect(firstNameAlert).toBeInTheDocument();
    expect(lastNameAlert).toBeInTheDocument();
    expect(emailAlert).toBeInTheDocument();
    expect(locationAlert).toBeInTheDocument();
  }
);
it(
  "Displays validation errors when user input in invalid and user" +
    " input is retained",
  async () => {
    render(<BookTasterForm venues={mockVenues} />);
    const user = userEvent.setup();
    const submitButton = screen.getByRole("button", { name: /^book/i });

    const firstNameInput = screen.getByLabelText(/^first name/i);
    const lastNameInput = screen.getByLabelText(/^last name/i);
    const emailInput = screen.getByLabelText(/^email/i);
    const optionInput = screen.getByRole("option", {
      name: /choose a choir/i,
    });

    // just spaces isn't a name
    await user.type(firstNameInput, "  ");

    await user.type(lastNameInput, "  ");
    await user.type(emailInput, "ab");
    await user.type(optionInput, "option 1");

    await user.click(submitButton);
    const firstNameValidationAlert = await screen.findByText(
      /please enter your first name/i
    );

    const lastNameValidationAlert = screen.getByText(
      /please enter your last name/i
    );

    const emailValidationAlert = screen.getByText(
      /Please check your email address/i
    );
    expect(firstNameValidationAlert).toBeInTheDocument();
    expect(lastNameValidationAlert).toBeInTheDocument();
    expect(emailValidationAlert).toBeInTheDocument();
    expect(firstNameInput).toHaveValue("  ");
    expect(lastNameInput).toHaveValue("  ");
    expect(emailInput).toHaveValue("ab");
  }
);

it("should display the correct error message when the user request to book a session is rejected", async () => {
  server.use(
    rest.post(
      "http://localhost/api/mailchimp/bookTasterSession",
      (req, res, ctx) => {
        const message = "It looks like you have already booked a taster";
        return res(ctx.status(401), ctx.json({ message }));
      }
    )
  );

  render(<BookTasterForm venues={mockVenues} />);
  const user = userEvent.setup();
  const submitButton = screen.getByRole("button", { name: /^book/i });

  const firstNameInput = screen.getByLabelText(/^first name/i);
  const lastNameInput = screen.getByLabelText(/^last name/i);
  const emailInput = screen.getByLabelText(/^email/i);
  // const optionInput = screen.getByLabelText(/^location/i);
  const dropdown = screen.getByLabelText("Location *");

  await user.type(firstNameInput, "John");

  await user.type(lastNameInput, "Smith");
  await user.type(emailInput, "john@example.com");
  await user.selectOptions(dropdown, ["Banstead"]);
  await user.click(submitButton);

  const alert = await screen.findByText(
    "It looks like you have already booked a taster"
  );
  expect(alert).toBeInTheDocument();
  expect(alert).toHaveClass("border-red-900 bg-red-400 text-red-900");
});

describe("Holiday banner", () => {
  it("Shows nothing when no holiday is on", async () => {
    render(<BookTasterForm venues={mockVenues} />);
    // Give the holiday check time to come back
    await screen.findByRole("button", { name: /^book/i });
    expect(screen.queryByText(/on holiday/i)).not.toBeInTheDocument();
  });

  it("Says when the choir is back while a holiday is on", async () => {
    server.use(
      rest.get("http://localhost/api/holidays/current", (req, res, ctx) =>
        res(ctx.status(200), ctx.json({ holiday: { back_on: "2026-10-26" } }))
      )
    );
    render(<BookTasterForm venues={mockVenues} />);
    expect(
      await screen.findByText("We are on holiday until Monday 26th October")
    ).toBeInTheDocument();
    server.resetHandlers();
  });
});

it("pre-selects the choir it's given (e.g. on a venue's own page)", async () => {
  render(<BookTasterForm venues={mockVenues} defaultChoir="Leatherhead" />);
  const dropdown = screen.getByRole("combobox");
  // still chosen after the form's first reset
  await waitFor(() => expect(dropdown).toHaveValue("Leatherhead"));
  // and its day, time and address are shown straight away
  expect(screen.getByText("Leatherhead Choir")).toBeInTheDocument();
});

describe("Once a taster is booked", () => {
  const book = async (firstName = "Jo", lastName = "Ng") => {
    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/^first name/i), firstName);
    await user.type(screen.getByLabelText(/^last name/i), lastName);
    await user.type(screen.getByLabelText(/^email/i), "jo@example.com");
    await user.selectOptions(screen.getByLabelText("Location *"), "Banstead");
    await user.click(await screen.findByRole("button", { name: /^book now/i }));
    return user;
  };

  it("accepts two-letter names, and says when to come with calendar links", async () => {
    render(<BookTasterForm venues={mockVenues} />);
    await book();

    expect(
      await screen.findByRole("heading", {
        name: "See you at Show Choir Banstead!",
      })
    ).toHaveFocus();
    expect(screen.getByText("Mondays, 8pm - 9:30pm")).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: "Google" })).toHaveAttribute(
      "href",
      expect.stringContaining("calendar.google.com")
    );
    expect(
      screen.getByRole("link", { name: "Apple or Outlook" })
    ).toHaveAttribute("href", expect.stringContaining("text/calendar"));
  });

  it("gives no date if the holidays couldn't be checked", async () => {
    server.use(
      rest.get("http://localhost/api/holidays/current", (req, res, ctx) =>
        res(ctx.status(200), ctx.json({ holiday: null }))
      )
    );
    render(<BookTasterForm venues={mockVenues} />);
    await book();
    await screen.findByText("Mondays, 8pm - 9:30pm");
    // time for the holiday check to come back
    await new Promise((resolve) => {
      setTimeout(resolve, 200);
    });
    expect(screen.queryByRole("link", { name: "Google" })).toBeNull();
    server.resetHandlers();
  });

  it("goes back to an empty form to book another", async () => {
    render(<BookTasterForm venues={mockVenues} />);
    const user = await book();
    await user.click(
      await screen.findByRole("button", { name: "Book another taster" })
    );
    expect(screen.getByLabelText(/^first name/i)).toHaveValue("");
    expect(screen.queryByText("Your mock session is booked")).toBeNull();
    // and a second booking works too
    await book("Al", "Li");
    expect(
      await screen.findByRole("heading", { name: /see you at show choir/i })
    ).toBeInTheDocument();
  });
});
