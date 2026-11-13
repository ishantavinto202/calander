import Link from "next/link";
import { Card } from "@/components/ui/card";
import { AuthForm, LogoutButton } from "@/features/auth/components/auth-form";
import { getCurrentUser } from "@/server/current-user";

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [params, user] = await Promise.all([searchParams, getCurrentUser()]);
  return (
    <Card className="p-6 sm:p-8">
      <h1 className="text-2xl font-semibold">Verify your email</h1>
      <p className="text-secondary mt-2 text-sm">
        Open the link in your email to activate your account. Links expire after
        one hour.
      </p>
      {params.error && (
        <p role="alert" className="text-missed mt-4 text-sm">
          The verification link could not be used. Request a new one below.
        </p>
      )}
      <AuthForm mode="verify" />
      <Link
        href="/login"
        className="my-6 block text-sm underline underline-offset-4"
      >
        Back to login
      </Link>
      {user && <LogoutButton />}
    </Card>
  );
}
