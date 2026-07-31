"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import {
  loginSchema,
  registrationSchema,
  type AuthActionState,
} from "@/features/auth/validation";
import { auth } from "@/server/auth";

export async function loginAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const result = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!result.success) {
    const errors = result.error.flatten().fieldErrors;
    return {
      fieldErrors: {
        email: errors.email?.[0],
        password: errors.password?.[0],
      },
    };
  }

  try {
    await auth.api.signInEmail({
      body: result.data,
      headers: await headers(),
    });
  } catch {
    return { error: "The email or password is incorrect." };
  }

  redirect("/today");
}

export async function registerAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const result = registrationSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!result.success) {
    const errors = result.error.flatten().fieldErrors;
    return {
      fieldErrors: {
        name: errors.name?.[0],
        email: errors.email?.[0],
        password: errors.password?.[0],
      },
    };
  }

  try {
    await auth.api.signUpEmail({
      body: result.data,
      headers: await headers(),
    });
  } catch {
    return { error: "An account with that email may already exist." };
  }

  redirect("/today");
}

export async function logoutAction() {
  await auth.api.signOut({
    headers: await headers(),
  });

  redirect("/login");
}
