import { getSupabaseClient } from "@/src/lib/supabase";
import {
  transformUserNoteToNoteCard,
  type UserNoteRecord,
} from "@/src/lib/user-notes";
import { getNoteColorOption, type NoteCard } from "@/src/store/academy-store";

type NoteMutationPayloadValue = string | boolean | null;
type NoteMutationPayload = Record<string, NoteMutationPayloadValue>;
type NoteMutationField =
  | "subject"
  | "summary"
  | "contentHtml"
  | "date"
  | "colorKey"
  | "pinned";
type MutationColumnOption = {
  column: string | null;
  value: NoteMutationPayloadValue;
};
type MutationFieldOptionMap = Partial<Record<NoteMutationField, MutationColumnOption[]>>;
type MutationFieldSelection = MutationColumnOption & {
  logicalField: NoteMutationField;
};
type NoteMutationCandidate = {
  payload: NoteMutationPayload;
  persistedFields: NoteMutationField[];
};
type NoteMutationResult = {
  data: UserNoteRecord | null;
  persistedFields: ReadonlySet<NoteMutationField>;
  usedLocalFallback: boolean;
};

const NOTE_CORE_FIELDS: NoteMutationField[] = ["subject", "contentHtml"];
const NOTE_OPTIONAL_FIELDS: NoteMutationField[] = ["summary", "date", "colorKey", "pinned"];
const MISSING_NOTE_ERROR_MESSAGE =
  "The note no longer exists in Supabase. It may have been deleted from another session.";
const USER_NOTES_SCHEMA_ERROR_MESSAGE =
  "Your Supabase user_notes table does not match this app yet. Run ansverse/supabase-schema.sql in the Supabase SQL editor, then retry.";

export async function getUserNotes(userId: string): Promise<NoteCard[]> {
  const normalizedUserId = normalizeRequiredIdentifier(userId, "notes user id");
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("user_notes")
    .select("*")
    .eq("user_id", normalizedUserId)
    .order("updated_at", { ascending: false });

  if (error) {
    throw normalizeSupabaseError(error, "Failed to load user notes from Supabase.");
  }

  return (data as UserNoteRecord[]).map(transformUserNoteToNoteCard);
}

export async function createUserNote(
  userId: string,
  note: Omit<NoteCard, "id">,
): Promise<NoteCard | null> {
  const normalizedUserId = normalizeRequiredIdentifier(userId, "notes user id");
  const supabase = getSupabaseClient();
  const mutation = await runUserNoteMutation(
    buildCreatePayloads(normalizedUserId, note),
    async (payload) =>
      supabase.from("user_notes").insert(payload).select("*").single(),
  );

  if (!mutation.data) {
    throw new Error("Supabase did not return the created note.");
  }

  return mergeMutatedNote(
    {
      id: mutation.data.id,
      ...note,
    },
    mutation.data,
    mutation.persistedFields,
  );
}

export async function updateUserNote(
  note: NoteCard,
  userId: string,
  updates: Partial<NoteCard>,
): Promise<NoteCard | null> {
  const payloads = buildUpdatePayloads(note, updates);
  const mergedNote = { ...note, ...updates };

  if (!payloads.length) {
    return mergedNote;
  }

  const normalizedNoteId = normalizeRequiredIdentifier(note.id, "note id");
  const normalizedUserId = normalizeRequiredIdentifier(userId, "notes user id");
  const supabase = getSupabaseClient();
  const mutation = await runUserNoteMutation(
    payloads,
    async (payload) =>
      supabase
        .from("user_notes")
        .update(payload)
        .eq("id", normalizedNoteId)
        .eq("user_id", normalizedUserId)
        .select("*")
        .single(),
    {
      allowLocalFallback: !hasRemoteCoreChanges(updates),
    },
  ).catch(async (error) => {
    if (error instanceof Error && error.message.includes("PGRST116")) {
      throw new Error(MISSING_NOTE_ERROR_MESSAGE);
    }
    throw error;
  });

  if (mutation.usedLocalFallback) {
    return mergedNote;
  }

  return mergeMutatedNote(mergedNote, mutation.data, mutation.persistedFields);
}

export async function deleteUserNote(noteId: string, userId: string): Promise<boolean> {
  const normalizedNoteId = normalizeRequiredIdentifier(noteId, "note id");
  const normalizedUserId = normalizeRequiredIdentifier(userId, "notes user id");
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from("user_notes")
    .delete()
    .eq("id", normalizedNoteId)
    .eq("user_id", normalizedUserId);

  if (error) {
    throw normalizeSupabaseError(error, "Failed to delete the note from Supabase.");
  }

  return true;
}

export function isMissingUserNoteError(error: unknown): boolean {
  return error instanceof Error && error.message.includes(MISSING_NOTE_ERROR_MESSAGE);
}

function buildCreatePayloads(userId: string, note: Omit<NoteCard, "id">): NoteMutationCandidate[] {
  return buildNoteMutationCandidates(
    { user_id: userId },
    {
      subject: [
        { column: "subject", value: note.subject },
        { column: "title", value: note.subject },
      ],
      contentHtml: [
        { column: "content_html", value: note.contentHtml },
        { column: "content", value: note.contentHtml },
      ],
      summary: [
        { column: "summary", value: note.summary },
        { column: null, value: null },
      ],
      date: [
        { column: "date", value: note.date },
        { column: null, value: null },
      ],
      colorKey: [
        { column: "color_key", value: note.colorKey },
        { column: null, value: null },
      ],
      pinned: [
        { column: "pinned", value: note.pinned },
        { column: null, value: null },
      ],
    },
  );
}

function buildUpdatePayloads(
  note: NoteCard,
  updates: Partial<NoteCard>,
): NoteMutationCandidate[] {
  const hasWriteableUpdates =
    updates.subject !== undefined ||
    updates.summary !== undefined ||
    updates.contentHtml !== undefined ||
    updates.colorKey !== undefined ||
    updates.pinned !== undefined;

  if (!hasWriteableUpdates) {
    return [];
  }

  const fieldOptions: MutationFieldOptionMap = {};

  if (updates.subject !== undefined) {
    fieldOptions.subject = [
      { column: "subject", value: updates.subject },
      { column: "title", value: updates.subject },
    ];
  }

  if (updates.contentHtml !== undefined) {
    fieldOptions.contentHtml = [
      { column: "content_html", value: updates.contentHtml },
      { column: "content", value: updates.contentHtml },
    ];
  }

  if (updates.summary !== undefined) {
    fieldOptions.summary = [
      { column: "summary", value: updates.summary },
      { column: null, value: null },
    ];
  }

  fieldOptions.date = [
    { column: "date", value: note.date },
    { column: null, value: null },
  ];

  if (updates.colorKey !== undefined) {
    fieldOptions.colorKey = [
      { column: "color_key", value: updates.colorKey },
      { column: null, value: null },
    ];
  }

  if (updates.pinned !== undefined) {
    fieldOptions.pinned = [
      { column: "pinned", value: updates.pinned },
      { column: null, value: null },
    ];
  }

  return buildNoteMutationCandidates({}, fieldOptions);
}

function buildNoteMutationCandidates(
  basePayload: NoteMutationPayload,
  fieldOptions: MutationFieldOptionMap,
): NoteMutationCandidate[] {
  const coreFields = NOTE_CORE_FIELDS.filter((field) => fieldOptions[field]?.length);
  const optionalFields = NOTE_OPTIONAL_FIELDS.filter((field) => fieldOptions[field]?.length);
  const coreSelections = buildFieldOptionSets(coreFields, fieldOptions);
  const optionalSelections = buildFieldOptionSets(optionalFields, fieldOptions);
  const resolvedCoreSelections = coreSelections.length ? coreSelections : [[]];
  const resolvedOptionalSelections = optionalSelections.length ? optionalSelections : [[]];
  const candidates: NoteMutationCandidate[] = [];
  const seenPayloads = new Set<string>();

  for (const coreSelection of resolvedCoreSelections) {
    for (const optionalSelection of resolvedOptionalSelections) {
      const payload: NoteMutationPayload = { ...basePayload };
      const persistedFields: NoteMutationField[] = [];

      for (const selection of [...coreSelection, ...optionalSelection]) {
        if (!selection.column) {
          continue;
        }

        payload[selection.column] = selection.value;
        persistedFields.push(selection.logicalField);
      }

      if (!hasPayloadValues(payload)) {
        continue;
      }

      const payloadSignature = Object.entries(payload)
        .sort(([leftKey], [rightKey]) => leftKey.localeCompare(rightKey))
        .map(([key, value]) => `${key}:${String(value)}`)
        .join("|");

      if (seenPayloads.has(payloadSignature)) {
        continue;
      }

      seenPayloads.add(payloadSignature);
      candidates.push({ payload, persistedFields });
    }
  }

  return candidates;
}

function buildFieldOptionSets(
  fields: NoteMutationField[],
  fieldOptions: MutationFieldOptionMap,
): MutationFieldSelection[][] {
  if (!fields.length) {
    return [[]];
  }

  const [field, ...remainingFields] = fields;
  const options = fieldOptions[field] ?? [];
  const remainingSelections = buildFieldOptionSets(remainingFields, fieldOptions);
  const selections: MutationFieldSelection[][] = [];

  for (const option of options) {
    for (const remainingSelection of remainingSelections) {
      selections.push([{ logicalField: field, ...option }, ...remainingSelection]);
    }
  }

  return selections;
}

function mergeMutatedNote(
  fallbackNote: NoteCard,
  data: UserNoteRecord | null,
  persistedFields: ReadonlySet<NoteMutationField>,
): NoteCard {
  if (!data) {
    return fallbackNote;
  }

  const noteFromSupabase = transformUserNoteToNoteCard(data);
  const subject = persistedFields.has("subject")
    ? noteFromSupabase.subject || fallbackNote.subject
    : fallbackNote.subject;
  const summary = persistedFields.has("summary")
    ? noteFromSupabase.summary || fallbackNote.summary
    : fallbackNote.summary;
  const contentHtml = persistedFields.has("contentHtml")
    ? resolvePersistedContentHtml(noteFromSupabase.contentHtml, fallbackNote.contentHtml)
    : fallbackNote.contentHtml;
  const date = persistedFields.has("date") ? noteFromSupabase.date || fallbackNote.date : fallbackNote.date;
  const colorKey = persistedFields.has("colorKey") ? noteFromSupabase.colorKey : fallbackNote.colorKey;
  const pinned =
    persistedFields.has("pinned") && typeof data.pinned === "boolean"
      ? noteFromSupabase.pinned
      : fallbackNote.pinned;

  return {
    ...noteFromSupabase,
    id: data.id ?? fallbackNote.id,
    subject,
    summary,
    contentHtml,
    date,
    createdAt: noteFromSupabase.createdAt ?? fallbackNote.createdAt,
    updatedAt: noteFromSupabase.updatedAt ?? fallbackNote.updatedAt,
    colorKey,
    pinned,
    accentClass: getNoteColorOption(colorKey).accentClass,
    icon: buildNoteIcon(subject, noteFromSupabase.icon, fallbackNote.icon),
  };
}

function resolvePersistedContentHtml(persistedContentHtml: string, fallbackContentHtml: string): string {
  return persistedContentHtml && persistedContentHtml !== "<p></p>"
    ? persistedContentHtml
    : fallbackContentHtml;
}

function buildNoteIcon(subject: string, primaryFallback?: string, secondaryFallback?: string): string {
  return subject.trim().slice(0, 3).toUpperCase() || primaryFallback || secondaryFallback || "NOT";
}

async function runUserNoteMutation(
  payloads: NoteMutationCandidate[],
  mutate: (
    payload: NoteMutationPayload,
  ) => Promise<{ data: UserNoteRecord | null; error: unknown }>,
  options?: {
    allowLocalFallback?: boolean;
  },
): Promise<NoteMutationResult> {
  let lastError: unknown = new Error("Supabase did not return a note record.");

  for (const candidate of payloads) {
    const { data, error } = await mutate(candidate.payload);

    if (!error && data) {
      return {
        data,
        persistedFields: new Set(candidate.persistedFields),
        usedLocalFallback: false,
      };
    }

    lastError = error ?? lastError;

    if (!isSchemaMismatchError(error)) {
      throw normalizeSupabaseError(error, "Supabase rejected the note change.");
    }
  }

  if (options?.allowLocalFallback && isSchemaMismatchError(lastError)) {
    return {
      data: null,
      persistedFields: new Set<NoteMutationField>(),
      usedLocalFallback: true,
    };
  }

  if (isSchemaMismatchError(lastError)) {
    throw new Error(USER_NOTES_SCHEMA_ERROR_MESSAGE);
  }

  throw normalizeSupabaseError(lastError, "Supabase did not return a note record.");
}

function hasRemoteCoreChanges(updates: Partial<NoteCard>): boolean {
  return updates.subject !== undefined || updates.contentHtml !== undefined;
}

function hasPayloadValues(payload: NoteMutationPayload): boolean {
  return Object.keys(payload).length > 0;
}

function normalizeRequiredIdentifier(
  value: string | null | undefined,
  label: string,
): string {
  const normalizedValue = value?.trim();

  if (
    !normalizedValue ||
    normalizedValue.toLowerCase() === "undefined" ||
    normalizedValue.toLowerCase() === "null"
  ) {
    throw new Error(`Cannot complete the note request because the ${label} is missing.`);
  }

  return normalizedValue;
}

function isSchemaMismatchError(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }

  const code =
    "code" in error && typeof error.code === "string" ? error.code : "";
  const message =
    "message" in error && typeof error.message === "string" ? error.message : "";

  return (
    code === "42703" ||
    code === "PGRST204" ||
    message.includes("Could not find the") ||
    message.includes("schema cache") ||
    message.includes("does not exist")
  );
}

function normalizeSupabaseError(error: unknown, fallbackMessage: string): Error {
  if (error instanceof Error) {
    return error;
  }

  if (typeof error === "string" && error.trim()) {
    return new Error(error);
  }

  if (error && typeof error === "object") {
    const code = "code" in error && typeof error.code === "string" ? error.code : "";
    const message = "message" in error && typeof error.message === "string" ? error.message : "";
    const details = "details" in error && typeof error.details === "string" ? error.details : "";
    const hint = "hint" in error && typeof error.hint === "string" ? error.hint : "";
    const fullMessage = [code, message, details, hint].filter(Boolean).join(" | ");

    if (fullMessage) {
      return new Error(fullMessage);
    }
  }

  return new Error(fallbackMessage);
}
