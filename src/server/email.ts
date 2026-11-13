import { APIError } from "better-auth/api";
import { env } from "@/env";

export function requireEmailDelivery() {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
    console.error("Authentication email delivery is not configured.");
    throw new APIError("SERVICE_UNAVAILABLE", {
      message: "Email delivery is temporarily unavailable.",
    });
  }
}

export async function sendAuthEmail(
  to: string,
  url: string,
  purpose: "verify" | "reset",
) {
  requireEmailDelivery();
  const subject =
    purpose === "verify"
      ? "Verify your Discipline email"
      : "Reset your Discipline password";
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
        "User-Agent": "Discipline/0.1",
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM,
        to: [to],
        subject,
        text: `${subject}\n\nOpen this link within one hour:\n${url}\n\nIf you did not request this, you can ignore this email.`,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error("Email provider rejected delivery");
  } catch {
    // Never log the recipient, request payload, token, or provider response.
    console.error("Authentication email delivery failed.");
    throw new APIError("SERVICE_UNAVAILABLE", {
      message: "Email delivery is temporarily unavailable. Please try again.",
    });
  }
}
