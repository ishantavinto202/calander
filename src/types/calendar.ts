export const itemCategories = [
  "medication",
  "gym",
  "habit",
  "task",
  "skincare",
  "health",
  "work",
  "study",
  "finance",
  "other",
] as const;
export const itemPriorities = ["high", "medium", "low"] as const;

export type ItemCategory = (typeof itemCategories)[number];
export type ItemPriority = (typeof itemPriorities)[number];

/**
 * Colour metadata per category. Colours come from theme tokens
 * (`--cat-*` in globals.css) so they follow light/dark mode. Class strings are
 * written out in full so Tailwind can see them.
 */
export const categoryMeta: Record<
  ItemCategory,
  {
    label: string;
    /** Plain colour name, for the colour picker. */
    colorName: string;
    /** CSS variable holding the category colour, for charts and inline styles. */
    cssVar: string;
    chip: string;
    swatch: string;
  }
> = {
  gym: {
    label: "Gym",
    colorName: "Blue",
    cssVar: "var(--cat-gym)",
    chip: "bg-cat-gym/15 border-cat-gym/30 text-cat-gym-text",
    swatch: "bg-cat-gym",
  },
  medication: {
    label: "Medication",
    colorName: "Green",
    cssVar: "var(--cat-medication)",
    chip: "bg-cat-medication/15 border-cat-medication/30 text-cat-medication-text",
    swatch: "bg-cat-medication",
  },
  habit: {
    label: "Habits",
    colorName: "Purple",
    cssVar: "var(--cat-habit)",
    chip: "bg-cat-habit/15 border-cat-habit/30 text-cat-habit-text",
    swatch: "bg-cat-habit",
  },
  task: {
    label: "General",
    colorName: "Amber",
    cssVar: "var(--cat-task)",
    chip: "bg-cat-task/15 border-cat-task/30 text-cat-task-text",
    swatch: "bg-cat-task",
  },
  skincare: {
    label: "Skincare",
    colorName: "Pink",
    cssVar: "var(--cat-skincare)",
    chip: "bg-cat-skincare/15 border-cat-skincare/30 text-cat-skincare-text",
    swatch: "bg-cat-skincare",
  },
  health: {
    label: "Health",
    colorName: "Red",
    cssVar: "var(--cat-health)",
    chip: "bg-cat-health/15 border-cat-health/30 text-cat-health-text",
    swatch: "bg-cat-health",
  },
  work: {
    label: "Work",
    colorName: "Slate",
    cssVar: "var(--cat-work)",
    chip: "bg-cat-work/15 border-cat-work/30 text-cat-work-text",
    swatch: "bg-cat-work",
  },
  study: {
    label: "Study",
    colorName: "Cyan",
    cssVar: "var(--cat-study)",
    chip: "bg-cat-study/15 border-cat-study/30 text-cat-study-text",
    swatch: "bg-cat-study",
  },
  finance: {
    label: "Finance",
    colorName: "Lime",
    cssVar: "var(--cat-finance)",
    chip: "bg-cat-finance/15 border-cat-finance/30 text-cat-finance-text",
    swatch: "bg-cat-finance",
  },
  other: {
    label: "Other",
    colorName: "Grey",
    cssVar: "var(--cat-other)",
    chip: "bg-cat-other/15 border-cat-other/30 text-cat-other-text",
    swatch: "bg-cat-other",
  },
};

/** A category the user created: a name plus one of the built-in colours. */
export interface CustomCategory {
  id: string;
  name: string;
  color: ItemCategory;
  version: number;
}

export interface CategoryDisplay {
  key: string;
  label: string;
  cssVar: string;
  chip: string;
  swatch: string;
}

/**
 * Items store a category key: a built-in key ("gym") or a custom category id.
 * Anything unknown (e.g. a deleted category) falls back to "Other".
 */
export function resolveCategory(
  key: string,
  customs: CustomCategory[],
): CategoryDisplay {
  const builtIn = (itemCategories as readonly string[]).includes(key)
    ? categoryMeta[key as ItemCategory]
    : null;
  if (builtIn) return { key, ...builtIn };
  const custom = customs.find((category) => category.id === key);
  if (custom) return { key, ...categoryMeta[custom.color], label: custom.name };
  return { key, ...categoryMeta.other };
}

export interface CalendarDayItem {
  id: string;
  date: string; // YYYY-MM-DD in the user's timezone
  title: string;
  isCompleted: boolean;
  /** Accidental-edit protection: a locked item can be ticked but not renamed. */
  isLocked: boolean;
  category: string;
  priority: ItemPriority | null;
  /** Optional "HH:mm" for future timed-event support. */
  time: string | null;
  position: number;
  version: number;
}

export interface DayNote {
  date: string;
  body: string;
  version: number;
}

/** The slice of an item that Insights needs. */
export interface HistoryItem {
  id: string;
  date: string;
  title: string;
  category: string;
  isCompleted: boolean;
}
