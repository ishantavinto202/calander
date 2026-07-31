import Link from "next/link";

import { Card } from "@/components/ui/card";

export function AuthCard({
  mode,
  children,
}: {
  mode: "login" | "register";
  children: React.ReactNode;
}) {
  const login = mode === "login";

  return (
    <Card className="p-6 sm:p-8">
      <h1 className="text-2xl font-semibold">
        {login ? "Welcome back" : "Create your account"}
      </h1>
      <p className="text-secondary mt-2 text-sm">
        {login
          ? "Continue building your daily consistency."
          : "Start tracking the habits that matter."}
      </p>
      {children}
      <p className="text-secondary mt-6 text-center text-sm">
        {login ? "New to Discipline?" : "Already have an account?"}{" "}
        <Link
          href={login ? "/register" : "/login"}
          className="text-foreground focus-visible:ring-completion-ring font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-2"
        >
          {login ? "Register" : "Log in"}
        </Link>
      </p>
    </Card>
  );
}
