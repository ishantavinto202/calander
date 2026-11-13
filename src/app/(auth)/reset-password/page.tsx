import Link from "next/link";
import { Card } from "@/components/ui/card";
import { AuthForm } from "@/features/auth/components/auth-form";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const token =
    typeof params.token === "string" && params.token.length <= 512
      ? params.token
      : "";
  return (
    <Card className="p-6 sm:p-8">
      <h1 className="text-2xl font-semibold">Choose a new password</h1>
      {!token || params.error ? (
        <p role="alert" className="text-missed mt-4 text-sm">
          This link is invalid or expired.{" "}
          <Link href="/forgot-password" className="underline">
            Request a new reset link.
          </Link>
        </p>
      ) : (
        <AuthForm mode="reset" token={token} />
      )}
      <Link
        href="/login"
        className="mt-6 block text-sm underline underline-offset-4"
      >
        Back to login
      </Link>
    </Card>
  );
}
