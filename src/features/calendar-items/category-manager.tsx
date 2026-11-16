"use client";

import { useState, type FormEvent } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  categoryMeta,
  itemCategories,
  type CustomCategory,
  type ItemCategory,
} from "@/types/calendar";
import type { DayItems } from "./use-day-items";

const field =
  "bg-card focus-visible:ring-completion-ring h-9 rounded-md border px-2 text-sm outline-none focus-visible:ring-2";

/** A row of colour dots. Only colours, so it can't be mistaken for a category. */
function ColorPicker({
  value,
  label,
  onChange,
}: {
  value: ItemCategory;
  label: string;
  onChange: (value: ItemCategory) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {itemCategories.map((color) => (
        <button
          key={color}
          type="button"
          role="radio"
          aria-checked={value === color}
          aria-label={categoryMeta[color].colorName}
          title={categoryMeta[color].colorName}
          onClick={() => onChange(color)}
          className={cn(
            "focus-visible:ring-completion-ring size-6 rounded-full outline-none focus-visible:ring-2",
            categoryMeta[color].swatch,
            value === color &&
              "ring-foreground ring-offset-card ring-2 ring-offset-2",
          )}
        />
      ))}
    </div>
  );
}

function CategoryRow({
  category,
  api,
}: {
  category: CustomCategory;
  api: DayItems;
}) {
  const [name, setName] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);

  function commit() {
    const next = (name ?? category.name).trim();
    setName(null);
    if (next && next !== category.name)
      void api.updateCategory(category, { name: next });
  }

  return (
    <li className="space-y-2">
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-expanded={picking}
          aria-label={`Change colour of ${category.name} (now ${categoryMeta[category.color].colorName})`}
          title="Change colour"
          onClick={() => setPicking((value) => !value)}
          className={cn(
            "focus-visible:ring-completion-ring size-6 shrink-0 rounded-full outline-none focus-visible:ring-2",
            categoryMeta[category.color].swatch,
          )}
        />
        <input
          value={name ?? category.name}
          maxLength={30}
          aria-label={`Rename category ${category.name}`}
          onChange={(event) => setName(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
            if (event.key === "Escape") {
              setName(null);
              event.currentTarget.blur();
            }
          }}
          className={cn(field, "min-w-0 flex-1")}
        />
        <button
          type="button"
          aria-label={`Delete category ${category.name}`}
          title="Delete (its items move to Other)"
          onClick={() => void api.deleteCategory(category.id)}
          className="text-muted hover:text-missed focus-visible:ring-completion-ring grid size-8 shrink-0 place-items-center rounded outline-none focus-visible:ring-2"
        >
          <Trash2 className="size-4" aria-hidden="true" />
        </button>
      </div>
      {picking && (
        <div className="pl-8">
          <ColorPicker
            value={category.color}
            label={`Colour for ${category.name}`}
            onChange={(color) => {
              void api.updateCategory(category, { color });
              setPicking(false);
            }}
          />
        </div>
      )}
    </li>
  );
}

export function CategoryManager({ api }: { api: DayItems }) {
  const [name, setName] = useState("");
  const [color, setColor] = useState<ItemCategory>("habit");
  const [added, setAdded] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const created = await api.createCategory(trimmed, color);
    if (created) {
      setName("");
      setAdded(created.name);
    }
  }

  return (
    <section aria-label="Categories" className="space-y-3">
      <div>
        <h3 className="text-sm font-medium">Your categories</h3>
        <p className="text-muted mt-0.5 text-xs">
          Add your own, then pick one from an item’s category menu above.
        </p>
      </div>

      {api.categories.length > 0 && (
        <ul className="space-y-2">
          {api.categories.map((category) => (
            <CategoryRow key={category.id} category={category} api={api} />
          ))}
        </ul>
      )}

      <form onSubmit={submit} className="space-y-2">
        <div className="flex gap-2">
          <label className="sr-only" htmlFor="new-category-name">
            New category name
          </label>
          <input
            id="new-category-name"
            value={name}
            maxLength={30}
            placeholder="New category name, e.g. Boxing"
            onChange={(event) => {
              setName(event.target.value);
              setAdded(null);
            }}
            className={cn(field, "min-w-0 flex-1")}
          />
          <Button type="submit" disabled={!name.trim()} className="h-9">
            Add
          </Button>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-secondary text-xs">Colour</span>
          <ColorPicker
            value={color}
            label="Colour for the new category"
            onChange={setColor}
          />
        </div>
        {added && (
          <p role="status" className="text-medication-complete text-xs">
            Added “{added}”. It’s now in every item’s category menu.
          </p>
        )}
      </form>
    </section>
  );
}
