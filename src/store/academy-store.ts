import { normalizeNotePlainText } from "@/src/lib/note-html";

export type SectionKey = "dashboard" | "notes" | "revision" | "sessions" | "news" | "profile";

export type RevisionFilterKey = "all" | "recent" | "pinned";

export type NoteCard = {
  id: string;
  subject: string;
  summary: string;
  contentHtml: string;
  date: string;
  createdAt?: string;
  updatedAt?: string;
  colorKey: NoteColorKey;
  pinned: boolean;
  accentClass: string;
  icon: string;
};

export type NoteColorKey =
  | "white"
  | "green"
  | "sky"
  | "pink"
  | "peach"
  | "lavender";

export type NoteColorOption = {
  key: NoteColorKey;
  label: string;
  accentClass: string;
};

export type NoteStructureInput = {
  id: string;
  subject: string;
  summary: string;
  contentHtml: string;
  colorKey: NoteColorKey;
  pinned: boolean;
  date?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type RevisionItem = {
  id: string;
  title: string;
  videos: number;
  pinned: boolean;
  videoItems?: RevisionVideo[];
};

export type RevisionVideo = {
  id: string;
  title: string;
  source: string;
  duration: string;
  thumbnailLabel: string;
  thumbnailClass: string;
  pinned?: boolean;
};

export type AcademyData = {
  notes: NoteCard[];
  revision: RevisionItem[];
};

export const sectionTabs: Array<{ key: SectionKey; label: string }> = [
  { key: "dashboard", label: "Dashboard" },
  { key: "notes", label: "Notes" },
  { key: "revision", label: "Revision" },
  { key: "sessions", label: "Sessions" },
  { key: "news", label: "News" },
  { key: "profile", label: "Profile" },
];

export const revisionFilters: Array<{ key: RevisionFilterKey; label: string }> = [
  { key: "all", label: "All" },
  { key: "recent", label: "Recent" },
  { key: "pinned", label: "Pinned" },
];

export const noteColorOptions: NoteColorOption[] = [
  { key: "white", label: "White", accentClass: "bg-[#ffffff]" },
  { key: "green", label: "Mint", accentClass: "bg-[#f0fdf4]" },
  { key: "sky", label: "Blue", accentClass: "bg-[#eff6ff]" },
  { key: "pink", label: "Pink", accentClass: "bg-[#fdf2f8]" },
  { key: "peach", label: "Peach", accentClass: "bg-[#fff7ed]" },
  { key: "lavender", label: "Rose", accentClass: "bg-[#fff1f2]" },
];

export function getNoteColorOption(colorKey: NoteColorKey): NoteColorOption {
  return noteColorOptions.find((option) => option.key === colorKey) ?? noteColorOptions[0];
}

export function buildNoteCard(input: NoteStructureInput): NoteCard {
  const normalizedSubject = input.subject.trim() || "Untitled Note";
  const normalizedSummary = normalizeNotePlainText(input.summary.trim());
  const createdAt = normalizeNoteTimestamp(input.createdAt);
  const updatedAt = normalizeNoteTimestamp(input.updatedAt) ?? createdAt;
  const date = normalizeNoteDate(input.date, updatedAt, createdAt);
  const colorOption = getNoteColorOption(input.colorKey);

  return {
    id: input.id,
    subject: normalizedSubject,
    summary: normalizedSummary,
    contentHtml: input.contentHtml,
    date,
    createdAt,
    updatedAt,
    colorKey: input.colorKey,
    pinned: input.pinned,
    accentClass: colorOption.accentClass,
    icon: createNoteIcon(normalizedSubject),
  };
}

function getNoteSortTimestamp(note: NoteCard): string {
  return note.updatedAt ?? note.createdAt ?? note.date;
}

function sortNotesByNewest(notes: NoteCard[]): NoteCard[] {
  return notes.slice().sort((left, right) => {
    return getNoteSortTimestamp(right).localeCompare(getNoteSortTimestamp(left));
  });
}

export function orderNotesForDisplay(notes: NoteCard[]): NoteCard[] {
  const sortedNotes = sortNotesByNewest(notes);
  return [
    ...sortedNotes.filter((note) => note.pinned),
    ...sortedNotes.filter((note) => !note.pinned),
  ];
}

export function searchNotes(notes: NoteCard[], searchQuery: string): NoteCard[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  if (!normalizedQuery) {
    return notes.slice();
  }

  return notes.filter((note) => getNoteSearchText(note).includes(normalizedQuery));
}

export function searchNotesByTitle(notes: NoteCard[], searchQuery: string): NoteCard[] {
  return searchNotes(orderNotesForDisplay(notes), searchQuery);
}

export function filterRevision(
  revisionItems: RevisionItem[],
  filter: RevisionFilterKey,
): RevisionItem[] {
  const orderedRevisionItems = [
    ...revisionItems.filter((item) => item.pinned),
    ...revisionItems.filter((item) => !item.pinned),
  ];

  switch (filter) {
    case "recent":
      return [
        ...revisionItems.slice().reverse().filter((item) => item.pinned),
        ...revisionItems.slice().reverse().filter((item) => !item.pinned),
      ];
    case "pinned":
      return orderedRevisionItems.filter((item) => item.pinned);
    case "all":
    default:
      return orderedRevisionItems;
  }
}

export function searchRevisionByTitle(
  revisionItems: RevisionItem[],
  searchQuery: string,
): RevisionItem[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const orderedRevisionItems = filterRevision(revisionItems, "all");

  if (!normalizedQuery) {
    return orderedRevisionItems;
  }

  return orderedRevisionItems.filter((item) =>
    item.title.toLowerCase().includes(normalizedQuery),
  );
}

export function getRevisionVideoCount(item: RevisionItem): number {
  return item.videoItems?.length ?? item.videos;
}

export function orderRevisionVideosForDisplay(videos: RevisionVideo[]): RevisionVideo[] {
  return [
    ...videos.filter((video) => Boolean(video.pinned)),
    ...videos.filter((video) => !Boolean(video.pinned)),
  ];
}

const fallbackRevisionVideoThumbnailThemes = [
  "from-cyan-500 via-sky-500 to-indigo-700",
  "from-violet-500 via-fuchsia-500 to-rose-600",
  "from-emerald-500 via-teal-500 to-cyan-700",
  "from-amber-400 via-orange-500 to-red-600",
  "from-lime-500 via-green-500 to-emerald-700",
  "from-blue-500 via-indigo-500 to-slate-800",
];

export function getRevisionPlaylistVideos(item: RevisionItem): RevisionVideo[] {
  const revisionVideos = item.videoItems?.length
    ? item.videoItems
    : item.videos <= 0
      ? []
      : Array.from({ length: item.videos }, (_, index) => ({
          id: `${item.id}-video-${index + 1}`,
          title: `${item.title} Revision Clip ${index + 1}`,
          source: "Revision Library",
          duration: `${10 + (index % 7)}:${index % 2 === 0 ? "12" : "48"}`,
          thumbnailLabel: `Part ${index + 1}`,
          thumbnailClass:
            fallbackRevisionVideoThumbnailThemes[
              index % fallbackRevisionVideoThumbnailThemes.length
            ],
          pinned: false,
        }));

  return orderRevisionVideosForDisplay(revisionVideos).map((video) => ({
    ...video,
    pinned: Boolean(video.pinned),
  }));
}

function getNoteSearchText(note: NoteCard): string {
  const contentText = normalizeNotePlainText(note.contentHtml.replace(/<[^>]+>/g, " "));

  return [note.subject, note.summary, contentText]
    .join(" ")
    .toLowerCase();
}

function createNoteIcon(subject: string): string {
  return subject.trim().slice(0, 3).toUpperCase() || "NOT";
}

function normalizeNoteTimestamp(value?: string): string | undefined {
  const normalizedValue = value?.trim();
  return normalizedValue || undefined;
}

function normalizeNoteDate(
  date?: string,
  updatedAt?: string,
  createdAt?: string,
): string {
  const normalizedDate = date?.trim();

  if (normalizedDate) {
    return normalizedDate.slice(0, 10);
  }

  const fallbackTimestamp = updatedAt ?? createdAt ?? new Date().toISOString();
  return fallbackTimestamp.slice(0, 10);
}
