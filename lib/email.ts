// Sends CoursePath's emails through Resend's HTTP API when RESEND_API_KEY and
// EMAIL_FROM are set. Without them (local development), the email is printed
// in the terminal running `npm run dev`, so a reset link can still be followed.

type Email = { to: string; subject: string; text: string; html: string };

export const emailConfigured = Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

export async function sendEmail(email: Email) {
  if (!emailConfigured) {
    console.info(`\n[email not configured] To: ${email.to}\nSubject: ${email.subject}\n\n${email.text}\n`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: email.to, subject: email.subject, text: email.text, html: email.html }),
  });
  if (!res.ok) throw new Error(`Resend refused the email (${res.status}): ${await res.text()}`);
}

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** The reset-password email: one link, valid for an hour. */
export function resetPasswordEmail(to: { name: string; email: string }, url: string): Email {
  const first = to.name.split(" ")[0];
  return {
    to: to.email,
    subject: "Reset your CoursePath password",
    text: `Hi ${first},\n\nSomeone asked to reset the password for your CoursePath account. To choose a new one, open this link within the next hour:\n\n${url}\n\nIf it wasn't you, ignore this email. Your password stays the same.\n\nCoursePath`,
    html: `<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;font-size:15px;line-height:1.55;color:#15171C;max-width:520px">
  <p>Hi ${escape(first)},</p>
  <p>Someone asked to reset the password for your CoursePath account. To choose a new one, use this link within the next hour:</p>
  <p><a href="${escape(url)}" style="display:inline-block;background:#2440D6;color:#FFFFFF;text-decoration:none;font-weight:600;padding:12px 22px;border-radius:999px">Choose a new password</a></p>
  <p style="color:#5B606B">If it wasn't you, ignore this email. Your password stays the same.</p>
  <p style="color:#5B606B">CoursePath</p>
</div>`,
  };
}
