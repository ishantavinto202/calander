import { redirect } from "next/navigation";

import { AuthCard } from "@/features/auth/components/auth-card";
import { RegistrationForm } from "@/features/auth/components/auth-form";
import { getCurrentUser } from "@/server/current-user";

export default async function RegisterPage() {
  if (await getCurrentUser()) {
    redirect("/today");
  }

  return (
    <AuthCard mode="register">
      <RegistrationForm />
    </AuthCard>
  );
}
