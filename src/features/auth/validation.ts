import { z } from "zod";

const email = z
  .string()
  .trim()
  .email("Enter a valid email address")
  .toLowerCase();
const password = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(128, "Password must be at most 128 characters");

export const loginSchema = z.object({
  email,
  password,
});

export const registrationSchema = loginSchema.extend({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
});

export type AuthActionState = {
  error?: string;
  success?: string;
  fieldErrors?: {
    name?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  };
};

export const emailSchema = z.object({ email });
export const resetSchema = z
  .object({ password, confirmPassword: z.string() })
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export function authErrorMessage(error: { status?: number; code?: string }) {
  if (error.status && error.status >= 500)
    return "The account service is temporarily unavailable. Please try again later.";
  if (error.status === 429)
    return "Too many attempts. Please wait a minute and try again.";
  if (error.code === "EMAIL_NOT_VERIFIED")
    return "Verify your email before logging in. Use the verification link below to request another email.";
  if (error.code === "INVALID_EMAIL_OR_PASSWORD")
    return "The email or password is incorrect.";
  if (error.code === "INVALID_TOKEN" || error.code === "TOKEN_EXPIRED")
    return "This link is invalid or expired. Request a new email and try again.";
  if (error.code === "USER_BANNED")
    return "This account is currently unavailable. Contact the site administrator.";
  return "We couldn’t complete your request. Please try again shortly. If you just registered, you can also request another verification email.";
}
