"use client";

import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Check,
  Droplet,
  Dumbbell,
  Heart,
  Pill,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { updateTrackers } from "./actions";
import type { TrackerData } from "./data";
import {
  colors,
  fieldTypes,
  icons,
  trackerKinds,
  type TrackerCommand,
  type TrackerField,
} from "./validation";

type Tracker = TrackerData["trackers"][number];
type Kind = Tracker["kind"];
const iconMap = {
  check: Check,
  pill: Pill,
  dumbbell: Dumbbell,
  book: BookOpen,
  droplet: Droplet,
  heart: Heart,
};
const colorClass = {
  blue: "bg-blue-100 text-blue-900 dark:bg-blue-950 dark:text-blue-200",
  green: "bg-green-100 text-green-900 dark:bg-green-950 dark:text-green-200",
  purple:
    "bg-purple-100 text-purple-900 dark:bg-purple-950 dark:text-purple-200",
  orange:
    "bg-orange-100 text-orange-900 dark:bg-orange-950 dark:text-orange-200",
  pink: "bg-pink-100 text-pink-900 dark:bg-pink-950 dark:text-pink-200",
  slate: "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-200",
};
const inputClass =
  "bg-elevated focus-visible:ring-completion-ring mt-1 block min-h-11 w-full rounded-lg border px-3 py-2 text-sm outline-none focus-visible:ring-2";
const kindLabel = { medication: "Medication", gym: "Gym", custom: "Custom" };

function newField(
  label = "New field",
  type: TrackerField["type"] = "checkbox",
): TrackerField {
  return { id: crypto.randomUUID(), label, type, archived: false };
}

function TrackerEditor({
  tracker,
  kind,
  tags,
  pending,
  onSave,
  onCancel,
}: {
  tracker?: Tracker;
  kind: Kind;
  tags: TrackerData["tags"];
  pending: boolean;
  onSave: (command: TrackerCommand) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(
    tracker?.name ?? (kind === "custom" ? "" : kindLabel[kind]),
  );
  const [description, setDescription] = useState(tracker?.description ?? "");
  const [icon, setIcon] = useState(
    tracker?.icon ??
      (kind === "medication" ? "pill" : kind === "gym" ? "dumbbell" : "check"),
  );
  const [color, setColor] = useState<Tracker["color"]>(
    tracker?.color ?? "blue",
  );
  const [fields, setFields] = useState<TrackerField[]>(
    () =>
      tracker?.fields ??
      (kind === "gym"
        ? [newField("Attended"), newField("Duration", "duration")]
        : [newField(kind === "medication" ? "Taken" : "Completed")]),
  );
  const [tagIds, setTagIds] = useState<string[]>(tracker?.tagIds ?? []);
  function submit(event: FormEvent) {
    event.preventDefault();
    onSave({
      op: "saveTracker",
      id: tracker?.id,
      version: tracker?.version ?? 0,
      name,
      description,
      kind,
      icon,
      color,
      fields,
      tagIds,
    });
  }
  return (
    <Card className="p-5 sm:p-7">
      <h2 className="text-lg font-semibold">
        {tracker
          ? "Edit tracker"
          : `New ${kindLabel[kind].toLowerCase()} tracker`}
      </h2>
      <form onSubmit={submit} className="mt-5 space-y-6">
        <fieldset disabled={pending} className="space-y-6 disabled:opacity-60">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium">
              Name
              <input
                required
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={inputClass}
                autoFocus
              />
            </label>
            <label className="text-sm font-medium">
              Icon
              <select
                value={icon}
                onChange={(e) => setIcon(e.target.value as Tracker["icon"])}
                className={inputClass}
              >
                {icons.map((icon) => (
                  <option key={icon} value={icon}>
                    {icon}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium">
              Color
              <select
                value={color}
                onChange={(e) => setColor(e.target.value as Tracker["color"])}
                className={inputClass}
              >
                {colors.map((color) => (
                  <option key={color}>{color}</option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium">
              Description
              <textarea
                maxLength={300}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={inputClass}
                rows={2}
              />
            </label>
          </div>
          <fieldset>
            <legend className="font-medium">Custom fields</legend>
            <p className="text-secondary mt-1 text-sm">
              Checkbox, number, duration (minutes), or short text. Archive a
              saved field to retain its definition; add a new field to use a
              different type.
            </p>
            <div className="mt-4 space-y-3">
              {fields.map((field, index) => (
                <div
                  key={field.id}
                  className="bg-elevated grid items-end gap-3 rounded-xl p-3 sm:grid-cols-[1fr_150px_auto]"
                >
                  <label className="text-sm">
                    Field {index + 1}
                    {field.archived ? " · Archived" : ""}
                    <input
                      required
                      maxLength={80}
                      value={field.label}
                      className={inputClass}
                      onChange={(e) =>
                        setFields(
                          fields.map((item) =>
                            item.id === field.id
                              ? { ...item, label: e.target.value }
                              : item,
                          ),
                        )
                      }
                    />
                  </label>
                  <label className="text-sm">
                    Type
                    <select
                      disabled={tracker?.fields.some(
                        (item) => item.id === field.id,
                      )}
                      value={field.type}
                      className={inputClass}
                      onChange={(e) =>
                        setFields(
                          fields.map((item) =>
                            item.id === field.id
                              ? {
                                  ...item,
                                  type: e.target.value as TrackerField["type"],
                                }
                              : item,
                          ),
                        )
                      }
                    >
                      {fieldTypes.map((type) => (
                        <option key={type}>{type}</option>
                      ))}
                    </select>
                  </label>
                  <Button
                    variant="ghost"
                    onClick={() =>
                      setFields(
                        tracker?.fields.some((item) => item.id === field.id)
                          ? fields.map((item) =>
                              item.id === field.id
                                ? { ...item, archived: !item.archived }
                                : item,
                            )
                          : fields.filter((item) => item.id !== field.id),
                      )
                    }
                  >
                    {tracker?.fields.some((item) => item.id === field.id)
                      ? field.archived
                        ? "Restore"
                        : "Archive"
                      : "Remove"}
                  </Button>
                </div>
              ))}
            </div>
            <Button
              variant="ghost"
              className="mt-3 border"
              disabled={fields.length >= 50}
              onClick={() => setFields([...fields, newField()])}
            >
              <Plus className="mr-2 size-4" aria-hidden="true" />
              Add field
            </Button>
          </fieldset>
          <fieldset>
            <legend className="font-medium">Tags</legend>
            {!tags.length && (
              <p className="text-secondary mt-2 text-sm">
                Create tags in the library, then assign them here.
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-3">
              {tags.map((tag) => (
                <label
                  key={tag.id}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${colorClass[tag.color]}`}
                >
                  <input
                    type="checkbox"
                    checked={tagIds.includes(tag.id)}
                    onChange={(e) =>
                      setTagIds(
                        e.target.checked
                          ? [...tagIds, tag.id]
                          : tagIds.filter((id) => id !== tag.id),
                      )
                    }
                  />
                  {tag.name}
                </label>
              ))}
            </div>
          </fieldset>
        </fieldset>
        <div className="flex gap-3">
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : "Save tracker"}
          </Button>
          <Button variant="ghost" disabled={pending} onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}

type Confirmation = {
  name: string;
  title: string;
  description: string;
  command: TrackerCommand;
};
function ConfirmDialog({
  value,
  pending,
  onConfirm,
  onClose,
}: {
  value: Confirmation;
  pending: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [typed, setTyped] = useState("");
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="confirm-title"
      onCancel={(event) => {
        if (pending) event.preventDefault();
        else onClose();
      }}
      className="bg-card text-foreground fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border p-6 shadow-xl backdrop:bg-black/60"
    >
      <h2 id="confirm-title" className="text-xl font-semibold">
        {value.title}
      </h2>
      <p className="text-secondary mt-3 text-sm">{value.description}</p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (typed === value.name) onConfirm();
        }}
        className="mt-5 space-y-4"
      >
        <label className="block text-sm">
          Type <strong className="break-words">{value.name}</strong> to confirm
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            className={inputClass}
            autoComplete="off"
            autoFocus
            disabled={pending}
          />
        </label>
        <div className="flex gap-3">
          <Button type="submit" disabled={typed !== value.name || pending}>
            {pending ? "Working…" : "Confirm"}
          </Button>
          <Button variant="ghost" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
        </div>
      </form>
    </dialog>
  );
}

export function TrackerManager({
  data,
  kind,
}: {
  data: TrackerData;
  kind?: Kind;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editor, setEditor] = useState<{
    tracker?: Tracker;
    kind: Kind;
  } | null>(null);
  const [archived, setArchived] = useState(false);
  const [tagFilter, setTagFilter] = useState("");
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [tagEdit, setTagEdit] = useState<TrackerData["tags"][number] | null>(
    null,
  );
  const [sourceId, setSourceId] = useState("");
  const [targetId, setTargetId] = useState("");
  function run(command: TrackerCommand) {
    setError("");
    setNotice("");
    startTransition(async () => {
      try {
        const result = await updateTrackers(command);
        if (result.error) {
          setError(result.error);
          setConfirmation(null);
          return;
        }
        setNotice("Changes saved.");
        setEditor(null);
        setConfirmation(null);
        setTagEdit(null);
        router.refresh();
      } catch {
        setError("Couldn’t reach the service. Please try again.");
        setConfirmation(null);
      }
    });
  }
  const trackers = data.trackers.filter(
    (item) =>
      (!kind || item.kind === kind) &&
      item.archived === archived &&
      (!tagFilter || item.tagIds.includes(tagFilter)),
  );
  const source = data.tags.find((tag) => tag.id === sourceId);
  const target = data.tags.find((tag) => tag.id === targetId);
  return (
    <div className="space-y-6">
      {error && (
        <p role="alert" className="text-missed bg-card rounded-xl border p-4">
          {error}{" "}
          <button
            className="underline"
            onClick={() => {
              setEditor(null);
              router.refresh();
            }}
          >
            Reload library
          </button>
        </p>
      )}
      {notice && (
        <p role="status" className="text-secondary text-sm">
          {notice}
        </p>
      )}
      {editor ? (
        <TrackerEditor
          key={editor.tracker?.id ?? editor.kind}
          {...editor}
          tags={data.tags}
          pending={pending}
          onSave={run}
          onCancel={() => setEditor(null)}
        />
      ) : (
        <>
          <div className="flex flex-wrap gap-3">
            {(kind ? [kind] : trackerKinds).map((type) => (
              <Button
                key={type}
                disabled={pending}
                onClick={() => {
                  setNotice("");
                  setEditor({ kind: type });
                }}
              >
                <Plus className="mr-2 size-4" aria-hidden="true" />
                {kindLabel[type]} tracker
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={archived}
                onChange={(e) => setArchived(e.target.checked)}
              />
              Show archived
            </label>
            <label className="text-sm">
              Filter by tag
              <select
                value={tagFilter}
                onChange={(e) => setTagFilter(e.target.value)}
                className={inputClass}
              >
                <option value="">All tags</option>
                {data.tags.map((tag) => (
                  <option key={tag.id} value={tag.id}>
                    {tag.name}
                  </option>
                ))}
              </select>
            </label>
            <span className="text-muted text-sm">
              {trackers.length} {trackers.length === 1 ? "tracker" : "trackers"}
            </span>
          </div>
          {!trackers.length && (
            <Card className="p-8 text-center">
              <h2 className="font-semibold">
                {archived ? "No archived trackers" : "Make this space your own"}
              </h2>
              <p className="text-secondary mt-2 text-sm">
                {tagFilter
                  ? "No trackers match this tag. Try another filter."
                  : archived
                    ? "Archived trackers stay here until you restore or delete them."
                    : "Start with a medication or gym template, or create a custom tracker."}
              </p>
            </Card>
          )}
          <div className="grid gap-4 xl:grid-cols-2">
            {trackers.map((item) => {
              const Icon = iconMap[item.icon];
              return (
                <Card key={item.id} className="min-w-0 p-5">
                  <div className="flex items-start gap-3">
                    <span
                      className={`grid size-11 shrink-0 place-items-center rounded-xl ${colorClass[item.color]}`}
                    >
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <h2 className="font-semibold break-words">{item.name}</h2>
                      <p className="text-muted text-xs">
                        {kindLabel[item.kind]}
                        {item.archived ? " · Archived" : ""}
                      </p>
                      {item.description && (
                        <p className="text-secondary mt-2 text-sm break-words">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {item.tagIds.map((id) => {
                      const tag = data.tags.find((tag) => tag.id === id);
                      return (
                        tag && (
                          <span
                            key={id}
                            className={`rounded-md px-2 py-1 text-xs ${colorClass[tag.color]}`}
                          >
                            {tag.name}
                          </span>
                        )
                      );
                    })}
                  </div>
                  <details className="mt-4">
                    <summary className="cursor-pointer text-sm">
                      {item.fields.filter((field) => !field.archived).length}{" "}
                      active fields
                    </summary>
                    <ul className="mt-2 space-y-2">
                      {item.fields.map((field) => (
                        <li
                          key={field.id}
                          className="flex items-center justify-between gap-2 text-sm"
                        >
                          <span className="min-w-0 break-words">
                            {field.label}{" "}
                            <span className="text-muted">
                              · {field.type}
                              {field.archived ? " · archived" : ""}
                            </span>
                          </span>
                          <Button
                            variant="ghost"
                            disabled={pending}
                            aria-label={`Permanently delete field ${field.label}`}
                            onClick={() =>
                              setConfirmation({
                                name: field.label,
                                title: "Delete field permanently?",
                                description:
                                  "This removes the field definition and cannot be undone. Use Edit tracker to archive it instead if you want to keep it.",
                                command: {
                                  op: "deleteField",
                                  id: item.id,
                                  version: item.version,
                                  fieldId: field.id,
                                  confirmation: field.label,
                                },
                              })
                            }
                          >
                            Delete
                          </Button>
                        </li>
                      ))}
                    </ul>
                  </details>
                  <div className="mt-5 flex flex-wrap gap-2 border-t pt-4">
                    <Button
                      variant="ghost"
                      className="border"
                      disabled={pending}
                      onClick={() =>
                        setEditor({ tracker: item, kind: item.kind })
                      }
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      disabled={pending}
                      onClick={() =>
                        run({
                          op: "archiveTracker",
                          id: item.id,
                          version: item.version,
                          archived: !item.archived,
                        })
                      }
                    >
                      {item.archived ? "Restore" : "Archive"}
                    </Button>
                    <Button
                      variant="ghost"
                      disabled={pending}
                      onClick={() =>
                        setConfirmation({
                          name: item.name,
                          title: "Delete tracker permanently?",
                          description:
                            "This removes the tracker, its schedule, fields, tag assignments, and all logged history. This cannot be undone. Archive it instead to keep it.",
                          command: {
                            op: "deleteTracker",
                            id: item.id,
                            version: item.version,
                            confirmation: item.name,
                          },
                        })
                      }
                    >
                      Delete
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
          <Card className="p-5 sm:p-7">
            <h2 className="text-lg font-semibold">Tags</h2>
            <p className="text-secondary mt-1 text-sm">
              Shared across your trackers. Renaming a tag keeps its assignments;
              deleting a tag keeps the trackers.
            </p>
            <form
              key={tagEdit?.id ?? data.tags.length}
              onSubmit={(event) => {
                event.preventDefault();
                const form = new FormData(event.currentTarget);
                run({
                  op: "saveTag",
                  id: tagEdit?.id,
                  name: String(form.get("name")),
                  color: String(form.get("color")) as Tracker["color"],
                });
              }}
              className="mt-4 flex flex-wrap items-end gap-3"
            >
              <label className="min-w-0 flex-1 text-sm">
                {tagEdit ? "Rename tag" : "New tag"}
                <input
                  name="name"
                  required
                  maxLength={40}
                  defaultValue={tagEdit?.name ?? ""}
                  className={inputClass}
                  disabled={pending}
                />
              </label>
              <label className="text-sm">
                Color
                <select
                  name="color"
                  defaultValue={tagEdit?.color ?? "blue"}
                  className={inputClass}
                  disabled={pending}
                >
                  {colors.map((color) => (
                    <option key={color}>{color}</option>
                  ))}
                </select>
              </label>
              <Button type="submit" disabled={pending}>
                {tagEdit ? "Save tag" : "Add tag"}
              </Button>
              {tagEdit && (
                <Button
                  variant="ghost"
                  disabled={pending}
                  onClick={() => setTagEdit(null)}
                >
                  Cancel
                </Button>
              )}
            </form>
            <ul className="mt-5 space-y-2">
              {data.tags.map((tag) => (
                <li key={tag.id} className="flex flex-wrap items-center gap-2">
                  <span
                    className={`mr-auto max-w-full rounded-lg px-3 py-1 text-sm break-words ${colorClass[tag.color]}`}
                  >
                    {tag.name}
                  </span>
                  <Button
                    variant="ghost"
                    disabled={pending}
                    aria-label={`Edit tag ${tag.name}`}
                    onClick={() => setTagEdit(tag)}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    disabled={pending}
                    aria-label={`Delete tag ${tag.name}`}
                    onClick={() =>
                      setConfirmation({
                        name: tag.name,
                        title: "Delete tag?",
                        description:
                          "The tag will be removed from all trackers. Your trackers and fields will remain.",
                        command: {
                          op: "deleteTag",
                          id: tag.id,
                          confirmation: tag.name,
                        },
                      })
                    }
                  >
                    Delete
                  </Button>
                </li>
              ))}
            </ul>
            {data.tags.length >= 2 && (
              <form
                className="mt-6 flex flex-wrap items-end gap-3 border-t pt-5"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (source && target && source.id !== target.id)
                    setConfirmation({
                      name: source.name,
                      title: "Merge tags?",
                      description: `Move all assignments from “${source.name}” into “${target.name}”, then delete “${source.name}”. Duplicate assignments will be combined.`,
                      command: {
                        op: "mergeTags",
                        sourceId: source.id,
                        targetId: target.id,
                        confirmation: source.name,
                      },
                    });
                }}
              >
                <label className="min-w-0 flex-1 text-sm">
                  Merge tag
                  <select
                    required
                    value={sourceId}
                    onChange={(e) => setSourceId(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Select source</option>
                    {data.tags.map((tag) => (
                      <option key={tag.id} value={tag.id}>
                        {tag.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="min-w-0 flex-1 text-sm">
                  Into
                  <select
                    required
                    value={targetId}
                    onChange={(e) => setTargetId(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Select destination</option>
                    {data.tags
                      .filter((tag) => tag.id !== sourceId)
                      .map((tag) => (
                        <option key={tag.id} value={tag.id}>
                          {tag.name}
                        </option>
                      ))}
                  </select>
                </label>
                <Button
                  type="submit"
                  variant="ghost"
                  className="border"
                  disabled={
                    pending || !source || !target || source.id === target.id
                  }
                >
                  Merge
                </Button>
              </form>
            )}
          </Card>
        </>
      )}
      {confirmation && (
        <ConfirmDialog
          value={confirmation}
          pending={pending}
          onClose={() => setConfirmation(null)}
          onConfirm={() => run(confirmation.command)}
        />
      )}
    </div>
  );
}
