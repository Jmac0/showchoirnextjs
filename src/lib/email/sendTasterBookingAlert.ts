import { Resend } from "resend";

// Tells the admin (ADMIN_EMAIL) about a taster booking that Mailchimp's usual
// welcome email may not cover: the person was already on the Prospects list
// (they've booked before, or used to be a member), or Mailchimp couldn't add
// them. Plain text, so nothing typed in the form can turn into a link or
// markup. Throws if it can't be sent.
export async function sendTasterBookingAlert(booking: {
  firstName: string;
  lastName: string;
  email: string;
  location: string;
  // Already on the Prospects list, or not added because Mailchimp failed
  alreadyOnList: boolean;
}) {
  const resend = new Resend(process.env.RESEND_API_KEY);
  const name = `${booking.firstName} ${booking.lastName}`;
  await resend.sendEmail({
    from: `${process.env.FROM_EMAIL}`,
    to: `${process.env.ADMIN_EMAIL}`,
    reply_to: booking.email,
    subject: `Taster booking: ${booking.location}`,
    text: [
      `${name} has booked a free taster at ${booking.location}.`,
      `Email: ${booking.email}`,
      "",
      booking.alreadyOnList
        ? "They were already on the Mailchimp Prospects list, so they may not get the usual automatic email. You might like to drop them a line."
        : "Mailchimp couldn't add them to the Prospects list, so they won't get the usual automatic email. Please add them by hand and drop them a line.",
    ].join("\n"),
  });
}
