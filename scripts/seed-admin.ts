import { config } from "dotenv";
import { eq } from "drizzle-orm";
import { z } from "zod";

config({ path: [".env.local", ".env"], quiet: true });

const adminSchema = z.object({
  ADMIN_NAME: z.string().trim().min(1).default("Admin"),
  ADMIN_EMAIL: z.email().transform((email) => email.toLowerCase()),
  ADMIN_PASSWORD: z.string().min(8).max(128),
});

async function seedAdmin() {
  const result = adminSchema.safeParse(process.env);

  if (!result.success) {
    const errors = result.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`Invalid admin seed configuration:\n${errors}`);
  }

  const { ADMIN_EMAIL, ADMIN_NAME, ADMIN_PASSWORD } = result.data;
  const [{ db }, { user }, { auth }] = await Promise.all([
    import("../src/db/index"),
    import("../src/db/schema/auth"),
    import("../src/server/auth"),
  ]);

  const existingUser = await db.query.user.findFirst({
    where: eq(user.email, ADMIN_EMAIL),
  });

  if (!existingUser) {
    await auth.api.createUser({
      body: {
        email: ADMIN_EMAIL,
        name: ADMIN_NAME,
        password: ADMIN_PASSWORD,
        role: "admin",
      },
    });
    console.log(`Created admin ${ADMIN_EMAIL}.`);
  } else if (existingUser.role !== "admin") {
    throw new Error(
      "Refusing to promote an existing non-admin account. Use a new admin email or review account ownership through a separate administrative process.",
    );
  } else {
    console.log(`Admin ${ADMIN_EMAIL} already exists.`);
  }

  await db
    .update(user)
    .set({ emailVerified: true })
    .where(eq(user.email, ADMIN_EMAIL));
  console.log(`Admin ${ADMIN_EMAIL} is ready to log in.`);
}

seedAdmin().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
