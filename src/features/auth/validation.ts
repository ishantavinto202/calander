import { z } from "zod";

const email = z.string().trim().email("Enter a valid email address");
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
  fieldErrors?: {
    name?: string;
    email?: string;
    password?: string;
  };
};
