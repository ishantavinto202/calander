"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";
import { authClient } from "@/features/auth/auth-client";
import {
  authErrorMessage,
  emailSchema,
  loginSchema,
  registrationSchema,
  resetSchema,
  type AuthActionState,
} from "@/features/auth/validation";

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button className="mt-2 w-full" type="submit" disabled={pending}>
      {pending ? "Please wait…" : label}
    </Button>
  );
}

function Field({
  id,
  label,
  type,
  autoComplete,
  error,
}: {
  id: "name" | "email" | "password" | "confirmPassword";
  label: string;
  type: "text" | "email" | "password";
  autoComplete: string;
  error?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        autoComplete={autoComplete}
        required
        maxLength={type === "password" ? 128 : id === "name" ? 80 : 254}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className="bg-elevated placeholder:text-muted focus-visible:ring-completion-ring h-11 w-full rounded-lg border px-3 text-sm outline-none focus-visible:ring-2"
      />
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-missed mt-1.5 text-sm"
        >
          {error}
        </p>
      )}
    </div>
  );
}

type Mode = "login" | "register" | "forgot" | "reset" | "verify";
const labels: Record<Mode, string> = {
  login: "Log in",
  register: "Create account",
  forgot: "Send reset link",
  reset: "Save new password",
  verify: "Send verification email",
};

export function AuthForm({ mode, token }: { mode: Mode; token?: string }) {
  const [state, formAction] = useActionState<AuthActionState, FormData>(
    async (_, form) => {
      const schema =
        mode === "register"
          ? registrationSchema
          : mode === "login"
            ? loginSchema
            : mode === "reset"
              ? resetSchema
              : emailSchema;
      const result = schema.safeParse(Object.fromEntries(form));
      if (!result.success) {
        const errors = result.error.flatten().fieldErrors;
        return {
          fieldErrors: Object.fromEntries(
            Object.entries(errors).map(([key, value]) => [key, value?.[0]]),
          ),
        };
      }
      const email = "email" in result.data ? result.data.email : "";
      const password = "password" in result.data ? result.data.password : "";
      try {
        const response =
          mode === "login"
            ? await authClient.signIn.email({ email, password })
            : mode === "register"
              ? await authClient.signUp.email({
                  email,
                  password,
                  name:
                    "name" in result.data &&
                    typeof result.data.name === "string"
                      ? result.data.name
                      : "",
                  callbackURL: "/login?verified=1",
                })
              : mode === "forgot"
                ? await authClient.requestPasswordReset({
                    email,
                    redirectTo: "/reset-password",
                  })
                : mode === "verify"
                  ? await authClient.sendVerificationEmail({
                      email,
                      callbackURL: "/login?verified=1",
                    })
                  : await authClient.resetPassword({
                      newPassword: password,
                      token,
                    });
        if (response.error) return { error: authErrorMessage(response.error) };
        if (mode === "login") {
          window.location.assign("/today");
          return {};
        }
        if (mode === "reset")
          return {
            success: "Password updated. Log in with your new password.",
          };
        if (mode === "forgot")
          return {
            success:
              "If an account matches that email, a reset link has been sent. Check your inbox and spam folder.",
          };
        return {
          success:
            "If your email needs verification, check your inbox and spam folder for a link. Already registered? Log in or request another verification email.",
        };
      } catch {
        return {
          error:
            "Couldn’t reach the service. Check your connection and try again.",
        };
      }
    },
    {},
  );

  return (
    <>
      {state.success && (
        <p role="status" className="bg-elevated mt-6 rounded-lg p-3 text-sm">
          {state.success}
        </p>
      )}
      {!(mode === "reset" && state.success) && (
        <form action={formAction} className="mt-8 space-y-5" noValidate>
          {mode === "register" && (
            <Field
              id="name"
              label="Name"
              type="text"
              autoComplete="name"
              error={state.fieldErrors?.name}
            />
          )}
          {mode !== "reset" && (
            <Field
              id="email"
              label="Email"
              type="email"
              autoComplete="email"
              error={state.fieldErrors?.email}
            />
          )}
          {["login", "register", "reset"].includes(mode) && (
            <Field
              id="password"
              label={mode === "reset" ? "New password" : "Password"}
              type="password"
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              error={state.fieldErrors?.password}
            />
          )}
          {mode === "reset" && (
            <Field
              id="confirmPassword"
              label="Confirm new password"
              type="password"
              autoComplete="new-password"
              error={state.fieldErrors?.confirmPassword}
            />
          )}
          {state.error && (
            <p
              role="alert"
              className="bg-missed/10 text-missed rounded-lg p-3 text-sm"
            >
              {state.error}
            </p>
          )}
          <SubmitButton label={labels[mode]} />
        </form>
      )}
      <div className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-sm">
        {mode === "login" && (
          <Link
            href="/forgot-password"
            className="underline underline-offset-4"
          >
            Forgot password?
          </Link>
        )}
        {(mode === "login" || mode === "register") && (
          <Link href="/verify-email" className="underline underline-offset-4">
            Resend verification
          </Link>
        )}
        {mode === "reset" && (
          <Link
            href="/forgot-password"
            className="underline underline-offset-4"
          >
            Request a new reset link
          </Link>
        )}
      </div>
    </>
  );
}

export function LoginForm() {
  return <AuthForm mode="login" />;
}
export function RegistrationForm() {
  return <AuthForm mode="register" />;
}

export function LogoutButton() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function logout() {
    setPending(true);
    setError("");
    try {
      const result = await authClient.signOut();
      if (result.error) {
        setError("Couldn’t log out. Please try again.");
        return;
      }
      window.location.assign("/login");
    } catch {
      setError("Couldn’t reach the service. Please try again.");
    } finally {
      setPending(false);
    }
  }
  return (
    <div>
      <Button
        variant="ghost"
        className="border"
        disabled={pending}
        onClick={logout}
      >
        {pending ? "Logging out…" : "Log out"}
      </Button>
      {error && (
        <p role="alert" className="text-missed mt-2 text-sm">
          {error}
        </p>
      )}
    </div>
  );
}
