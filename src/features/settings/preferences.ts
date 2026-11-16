import { z } from "zod";

export const preferencesSchema = z.object({
  timezone: z
    .string()
    .min(1)
    .max(100)
    .refine((value) => {
      try {
        new Intl.DateTimeFormat("en", { timeZone: value });
        return true;
      } catch {
        return false;
      }
    }, "Choose a valid timezone"),
  currency: z
    .string()
    .refine(
      (value) => Intl.supportedValuesOf("currency").includes(value),
      "Choose a valid currency",
    ),
  weekStartsOn: z.union([z.literal(0), z.literal(1), z.literal(6)]),
  dateFormat: z.enum(["mdy", "dmy", "iso"]),
  timeFormat: z.enum(["12", "24"]),
});

export type Preferences = z.infer<typeof preferencesSchema>;
export const defaultPreferences: Preferences = {
  timezone: "UTC",
  currency: "USD",
  weekStartsOn: 0,
  dateFormat: "mdy",
  timeFormat: "12",
};
export const dateLocale = (format: Preferences["dateFormat"]) =>
  format === "dmy" ? "en-GB" : format === "iso" ? "sv-SE" : "en-US";
