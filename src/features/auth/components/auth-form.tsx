"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";
import { loginAction, registerAction } from "@/features/auth/actions";
import type { AuthActionState } from "@/features/auth/validation";

const initialState: AuthActionState = {};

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
  id: "name" | "email" | "password";
  label: string;
  type: "text" | "email" | "password";
  autoComplete: string;
  error?: string;
}) {
  const errorId = `${id}-error`;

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
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className="bg-elevated placeholder:text-muted focus-visible:ring-completion-ring h-11 w-full rounded-lg border px-3 text-sm transition-shadow outline-none focus-visible:ring-2"
      />
      {error ? (
        <p id={errorId} className="text-missed mt-1.5 text-sm">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function AuthForm({ mode }: { mode: "login" | "register" }) {
  const registering = mode === "register";
  const [state, formAction] = useActionState(
    registering ? registerAction : loginAction,
    initialState,
  );

  return (
    <form action={formAction} className="mt-8 space-y-5" noValidate>
      {registering ? (
        <Field
          id="name"
          label="Name"
          type="text"
          autoComplete="name"
          error={state.fieldErrors?.name}
        />
      ) : null}
      <Field
        id="email"
        label="Email"
        type="email"
        autoComplete="email"
        error={state.fieldErrors?.email}
      />
      <Field
        id="password"
        label="Password"
        type="password"
        autoComplete={registering ? "new-password" : "current-password"}
        error={state.fieldErrors?.password}
      />
      {state.error ? (
        <p
          role="alert"
          className="bg-missed/10 text-missed rounded-lg p-3 text-sm"
        >
          {state.error}
        </p>
      ) : null}
      <SubmitButton label={registering ? "Create account" : "Log in"} />
    </form>
  );
}

export function LoginForm() {
  return <AuthForm mode="login" />;
}

export function RegistrationForm() {
  return <AuthForm mode="register" />;
}
