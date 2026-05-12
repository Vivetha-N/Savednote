import { getNoteColorOption, type NoteCard } from "@/src/store/academy-store";
import { isNoteColorKey } from "@/src/lib/user-notes";
import { normalizeNotePlainText } from "@/src/lib/note-html";

const USER_NOTE_CACHE_PREFIX = "academy-user-notes";

function getUserNoteCacheKey(userId: string) {
  return `${USER_NOTE_CACHE_PREFIX}:${userId}`;
}

function getNoteTimestamp(note: NoteCard) {
  return note.updatedAt ?? note.createdAt ?? note.date;
}

function getNoteDuplicateSignature(note: NoteCard): string {
  const contentText = normalizeNotePlainText(note.contentHtml.replace(/<[^>]+>/g, " "));

  return [
    note.subject.trim().toLowerCase(),
    note.summary.trim().toLowerCase(),
    contentText.trim().toLowerCase(),
    note.date.trim(),
    note.colorKey,
    String(note.pinned),
  ].join("|");
}

export function dedupeUserNotes(notes: NoteCard[]): NoteCard[] {
  const seenSignatures = new Set<string>();
  const dedupedNotes: NoteCard[] = [];

  for (const note of notes) {
    const noteSignature = getNoteDuplicateSignature(note);

    if (seenSignatures.has(noteSignature)) {
      continue;
    }

    seenSignatures.add(noteSignature);
    dedupedNotes.push(note);
  }

  return dedupedNotes;
}

export function readCachedUserNotes(userId: string): NoteCard[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const cachedValue = window.localStorage.getItem(getUserNoteCacheKey(userId));

    if (!cachedValue) {
      return [];
    }

    const parsedValue = JSON.parse(cachedValue);
    return Array.isArray(parsedValue)
      ? dedupeUserNotes((parsedValue as NoteCard[]).map((note) => ({
          ...note,
          colorKey:
            typeof note.colorKey === "string" && isNoteColorKey(note.colorKey)
              ? note.colorKey
              : "white",
          accentClass: getNoteColorOption(
            typeof note.colorKey === "string" && isNoteColorKey(note.colorKey)
              ? note.colorKey
              : "white",
          ).accentClass,
          summary: typeof note.summary === "string" ? normalizeNotePlainText(note.summary) : "",
        })))
      : [];
  } catch {
    return [];
  }
}

export function writeCachedUserNotes(userId: string, notes: NoteCard[]) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(getUserNoteCacheKey(userId), JSON.stringify(dedupeUserNotes(notes)));
  } catch {
    // Ignore local cache write failures and keep the in-memory notes available.
  }
}

export function mergeUserNotes(
  remoteNotes: NoteCard[],
  cachedNotes: NoteCard[],
  options?: {
    preserveCachedOnly?: boolean | ((note: NoteCard) => boolean);
  },
): NoteCard[] {
  const preserveCachedOnly = options?.preserveCachedOnly ?? true;
  const notesById = new Map<string, NoteCard>();

  for (const note of remoteNotes) {
    notesById.set(note.id, note);
  }

  for (const cachedNote of cachedNotes) {
    const existingNote = notesById.get(cachedNote.id);

    if (!existingNote) {
      const shouldPreserveCachedOnly =
        typeof preserveCachedOnly === "function"
          ? preserveCachedOnly(cachedNote)
          : preserveCachedOnly;

      if (shouldPreserveCachedOnly) {
        notesById.set(cachedNote.id, cachedNote);
      }
      continue;
    }

    if (getNoteTimestamp(cachedNote).localeCompare(getNoteTimestamp(existingNote)) >= 0) {
      notesById.set(cachedNote.id, cachedNote);
    }
  }

  return dedupeUserNotes(Array.from(notesById.values()));
}

export function isConnectivityError(error: unknown): boolean {
  const errorMessage =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "";

  return (
    error instanceof TypeError ||
    errorMessage.includes("Failed to fetch") ||
    errorMessage.includes("NetworkError") ||
    errorMessage.includes("Load failed")
  );
}
