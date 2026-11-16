"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { savePreferences } from "./actions";
import { dateLocale, type Preferences } from "./preferences";

export function PreferencesForm({ initial }: { initial: Preferences }) {
  const [values, setValues] = useState(initial);
  const [state, action, pending] = useActionState(savePreferences, {});
  const inputClass =
    "bg-elevated focus-visible:ring-completion-ring mt-2 h-11 w-full rounded-lg border px-3 text-sm outline-none focus-visible:ring-2";
  const timezones = Array.from(
    new Set([
      initial.timezone,
      values.timezone,
      "UTC",
      ...Intl.supportedValuesOf("timeZone"),
    ]),
  ).sort();
  return (
    <form action={action} className="mt-6 space-y-6">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="timezone" className="text-sm font-medium">
            Timezone
          </label>
          <select
            id="timezone"
            name="timezone"
            value={values.timezone}
            onChange={(e) => setValues({ ...values, timezone: e.target.value })}
            className={inputClass}
          >
            {timezones.map((zone) => (
              <option key={zone}>{zone}</option>
            ))}
          </select>
          <Button
            variant="ghost"
            className="mt-1 px-0 text-xs"
            onClick={() =>
              setValues({
                ...values,
                timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
              })
            }
          >
            Use device timezone
          </Button>
        </div>
        <div>
          <label htmlFor="currency" className="text-sm font-medium">
            Default currency
          </label>
          <select
            id="currency"
            name="currency"
            value={values.currency}
            onChange={(e) => setValues({ ...values, currency: e.target.value })}
            className={inputClass}
          >
            {Intl.supportedValuesOf("currency").map((currency) => (
              <option key={currency}>{currency}</option>
            ))}
          </select>
          <p className="text-muted mt-2 text-xs">
            Default for future finance entries; this does not convert amounts.
          </p>
        </div>
        <div>
          <label htmlFor="weekStartsOn" className="text-sm font-medium">
            Week starts on
          </label>
          <select
            id="weekStartsOn"
            name="weekStartsOn"
            value={values.weekStartsOn}
            onChange={(e) =>
              setValues({
                ...values,
                weekStartsOn: Number(
                  e.target.value,
                ) as Preferences["weekStartsOn"],
              })
            }
            className={inputClass}
          >
            <option value="0">Sunday</option>
            <option value="1">Monday</option>
            <option value="6">Saturday</option>
          </select>
        </div>
        <div>
          <label htmlFor="dateFormat" className="text-sm font-medium">
            Date format
          </label>
          <select
            id="dateFormat"
            name="dateFormat"
            value={values.dateFormat}
            onChange={(e) =>
              setValues({
                ...values,
                dateFormat: e.target.value as Preferences["dateFormat"],
              })
            }
            className={inputClass}
          >
            <option value="mdy">MM/DD/YYYY</option>
            <option value="dmy">DD/MM/YYYY</option>
            <option value="iso">YYYY-MM-DD</option>
          </select>
        </div>
        <div>
          <label htmlFor="timeFormat" className="text-sm font-medium">
            Time format
          </label>
          <select
            id="timeFormat"
            name="timeFormat"
            value={values.timeFormat}
            onChange={(e) =>
              setValues({
                ...values,
                timeFormat: e.target.value as Preferences["timeFormat"],
              })
            }
            className={inputClass}
          >
            <option value="12">12-hour (2:30 PM)</option>
            <option value="24">24-hour (14:30)</option>
          </select>
        </div>
      </div>
      <p className="text-secondary text-sm">
        Date preview:{" "}
        {new Date(2026, 8, 13, 12).toLocaleDateString(
          dateLocale(values.dateFormat),
          { year: "numeric", month: "2-digit", day: "2-digit" },
        )}
      </p>
      {state.error && (
        <p role="alert" className="text-missed text-sm">
          {state.error}
        </p>
      )}
      {state.success && (
        <p role="status" className="text-secondary text-sm">
          {state.success}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save preferences"}
      </Button>
    </form>
  );
}
