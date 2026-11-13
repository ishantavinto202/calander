import { redirect } from "next/navigation";

import { AuthCard } from "@/features/auth/components/auth-card";
import { LoginForm } from "@/features/auth/components/auth-form";
import { getCurrentUser } from "@/server/current-user";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getCurrentUser();
  if (user) redirect(user.emailVerified ? "/today" : "/verify-email");
  const params = await searchParams;

  return (
    <AuthCard mode="login">
      {params.verified === "1" && (
        <p role="status" className="text-secondary mt-4 text-sm">
          Email verified. You can now log in.
        </p>
      )}
      <LoginForm />
    </AuthCard>
  );
}
