import Link from "next/link";
import { Card } from "@/components/ui/card";
import { AuthForm } from "@/features/auth/components/auth-form";

export default function ForgotPasswordPage() {
  return (
    <Card className="p-6 sm:p-8">
      <h1 className="text-2xl font-semibold">Reset your password</h1>
      <p className="text-secondary mt-2 text-sm">
        We’ll email you a link to choose a new password.
      </p>
      <AuthForm mode="forgot" />
      <Link
        href="/login"
        className="mt-6 block text-sm underline underline-offset-4"
      >
        Back to login
      </Link>
    </Card>
  );
}
