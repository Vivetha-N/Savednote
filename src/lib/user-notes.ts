import {
  buildNoteCard,
  type NoteCard,
  type NoteColorKey,
} from "@/src/store/academy-store";
import { normalizeNotePlainText, summarizeNoteHtml } from "@/src/lib/note-html";

const noteColorKeys: NoteColorKey[] = [
  "white",
  "green",
  "sky",
  "pink",
  "peach",
  "lavender",
];

export type UserNoteRecord = {
  id: string;
  user_id?: string | null;
  question_id?: string | null;
  title?: string | null;
  content?: string | null;
  subject?: string | null;
  summary?: string | null;
  content_html?: string | null;
  date?: string | null;
  color_key?: string | null;
  pinned?: boolean | null;
  created_at?: string | null;
  updated_at?: string | null;
};

export function transformUserNoteToNoteCard(userNote: UserNoteRecord): NoteCard {
  const subject = getFirstPopulatedString(userNote.subject, userNote.title, "Untitled Note");
  const contentHtml = normalizeStoredContent(userNote.content_html ?? userNote.content);
  const summary = getFirstPopulatedString(
    userNote.summary ? normalizeNotePlainText(userNote.summary) : "",
    summarizeStoredContent(contentHtml),
  );
  const rawColorKey = userNote.color_key ?? "";
  const colorKey: NoteColorKey = isNoteColorKey(rawColorKey) ? rawColorKey : "white";
  const dateSource = getFirstPopulatedString(
    userNote.date,
    userNote.updated_at,
    userNote.created_at,
    new Date().toISOString(),
  );

  return buildNoteCard({
    id: userNote.id,
    subject,
    summary,
    contentHtml,
    date: dateSource,
    createdAt: userNote.created_at ?? undefined,
    updatedAt: userNote.updated_at ?? undefined,
    colorKey,
    pinned: Boolean(userNote.pinned),
  });
}

export function isNoteColorKey(colorKey: string): colorKey is NoteColorKey {
  return noteColorKeys.includes(colorKey as NoteColorKey);
}

function getFirstPopulatedString(...values: Array<string | null | undefined>): string {
  for (const value of values) {
    const normalizedValue = value?.trim();

    if (normalizedValue) {
      return normalizedValue;
    }
  }

  return "";
}

function normalizeStoredContent(content: string | null | undefined): string {
  const normalizedContent = content?.trim();

  if (!normalizedContent) {
    return "<p></p>";
  }

  if (/<\/?[a-z][\s\S]*>/i.test(normalizedContent)) {
    return normalizedContent;
  }

  return normalizedContent
    .split(/\n+/)
    .map((paragraph) => `<p>${escapeHtml(paragraph.trim())}</p>`)
    .join("");
}

function summarizeStoredContent(contentHtml: string): string {
  return summarizeNoteHtml(contentHtml);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
