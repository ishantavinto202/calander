import { redirect } from "next/navigation";

import { AuthCard } from "@/features/auth/components/auth-card";
import { LoginForm } from "@/features/auth/components/auth-form";
import { getCurrentUser } from "@/server/current-user";

export default async function LoginPage() {
  if (await getCurrentUser()) {
    redirect("/today");
  }

  return (
    <AuthCard mode="login">
      <LoginForm />
    </AuthCard>
  );
}
