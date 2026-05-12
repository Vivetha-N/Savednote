"use client";

import { useEffect, useRef, useState } from "react";

import {
  DEMO_NOTES_USER_ID,
  resolveUserId,
} from "@/src/config/user";
import { isSupabaseConfigured } from "@/src/lib/supabase";
import {
  dedupeUserNotes,
  isConnectivityError,
  mergeUserNotes,
  readCachedUserNotes,
  writeCachedUserNotes,
} from "@/src/lib/user-note-cache";
import {
  buildNoteCard,
  getRevisionPlaylistVideos,
  orderRevisionVideosForDisplay,
  searchNotesByTitle,
  searchRevisionByTitle,
  type AcademyData,
  type NoteColorKey,
  type NoteCard,
  type RevisionItem,
  type SectionKey,
  getNoteColorOption,
} from "@/src/store/academy-store";
import {
  createUserNote,
  deleteUserNote,
  getUserNotes,
  isMissingUserNoteError,
  updateUserNote,
} from "@/src/service/supabase-service";

const LOCAL_ONLY_NOTE_ID_PREFIX = "local-note-";
const LOCAL_ONLY_REVISION_ID_PREFIX = "local-revision-";

export function useAcademyDashboardController(data: AcademyData, userId: string | null) {
  const resolvedUserId = resolveUserId(userId);
  const isSupabaseReady = isSupabaseConfigured();
  const isDemoMode = !resolvedUserId || !isSupabaseReady;
  const localNotesUserId = resolvedUserId ?? DEMO_NOTES_USER_ID;
  const [activeSection, setActiveSection] = useState<SectionKey>("notes");
  const [notes, setNotes] = useState<NoteCard[]>([]);
  const [revisionItems, setRevisionItems] = useState<RevisionItem[]>(() => data.revision);
  const [isAddNoteOpen, setIsAddNoteOpen] = useState(false);
  const [isAddRevisionOpen, setIsAddRevisionOpen] = useState(false);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notesSearchQuery, setNotesSearchQuery] = useState("");
  const [revisionSearchQuery, setRevisionSearchQuery] = useState("");
  const addNoteRequestRef = useRef<Promise<boolean> | null>(null);
  const noteMutationVersionsRef = useRef<Map<string, number>>(new Map());

  const notesSetupMessage = null;
  const notesStatusMessage = null;
  const visibleNotes = searchNotesByTitle(notes, notesSearchQuery);
  const visibleRevision = searchRevisionByTitle(revisionItems, revisionSearchQuery);
  const showFloatingAction = activeSection === "notes" || activeSection === "revision";
  const selectedNote = notes.find((note) => note.id === selectedNoteId) ?? null;

  useEffect(() => {
    let isDisposed = false;
    let activeRequestId = 0;

    async function loadNotes(showCachedBeforeFetch = true) {
      const requestId = ++activeRequestId;
      setIsLoading(true);

      const cachedNotes = readCachedUserNotes(localNotesUserId);

      if (isDemoMode) {
        const demoNotes = mergeUserNotes(data.notes, cachedNotes);
        if (isDisposed || requestId !== activeRequestId) {
          return;
        }
        setNotes(demoNotes);
        setIsLoading(false);
        return;
      }

      if (showCachedBeforeFetch && cachedNotes.length) {
        if (isDisposed || requestId !== activeRequestId) {
          return;
        }
        setNotes(cachedNotes);
      }

      try {
        const userNotes = await getUserNotes(resolvedUserId);
        if (isDisposed || requestId !== activeRequestId) {
          return;
        }
        setNotes(
          mergeUserNotes(userNotes, cachedNotes, {
            preserveCachedOnly: (note) => isLocalOnlyNoteId(note.id),
          }),
        );
      } catch (error) {
        console.error("Failed to load notes:", error);

        if (isDisposed || requestId !== activeRequestId) {
          return;
        }

        if (cachedNotes.length) {
          setNotes(cachedNotes);
        }
      } finally {
        if (!isDisposed && requestId === activeRequestId) {
          setIsLoading(false);
        }
      }
    }

    void loadNotes();

    if (!isDemoMode) {
      function syncNotesFromSupabase() {
        if (document.visibilityState === "hidden") {
          return;
        }

        void loadNotes(false);
      }

      window.addEventListener("focus", syncNotesFromSupabase);
      document.addEventListener("visibilitychange", syncNotesFromSupabase);

      return () => {
        isDisposed = true;
        window.removeEventListener("focus", syncNotesFromSupabase);
        document.removeEventListener("visibilitychange", syncNotesFromSupabase);
      };
    }

    return () => {
      isDisposed = true;
    };
  }, [data.notes, isDemoMode, localNotesUserId, resolvedUserId]);

  useEffect(() => {
    if (isLoading) {
      return;
    }

    writeCachedUserNotes(localNotesUserId, notes);
  }, [isLoading, localNotesUserId, notes]);

  function openAddNoteModal() {
    setIsAddNoteOpen(true);
  }

  function closeAddNoteModal() {
    setIsAddNoteOpen(false);
  }

  function openAddRevisionModal() {
    setIsAddRevisionOpen(true);
  }

  function closeAddRevisionModal() {
    setIsAddRevisionOpen(false);
  }

  async function addNote(input: {
    subject: string;
    summary: string;
    contentHtml: string;
    colorKey: NoteColorKey;
    pinned: boolean;
  }): Promise<boolean> {
    if (addNoteRequestRef.current) {
      return addNoteRequestRef.current;
    }

    const nowIso = new Date().toISOString();
    const noteData = buildNoteCard({
      id: createLocalOnlyNoteId(),
      subject: input.subject,
      summary: input.summary,
      contentHtml: input.contentHtml,
      date: nowIso,
      createdAt: nowIso,
      updatedAt: nowIso,
      colorKey: input.colorKey,
      pinned: input.pinned,
    });
    const { id: localNoteId, ...notePayload } = noteData;
    const addNoteRequest = (async () => {
      if (isDemoMode) {
        setNotes((currentNotes) => dedupeUserNotes([noteData, ...currentNotes]));
        setActiveSection("notes");
        return true;
      }

      setNotes((currentNotes) => dedupeUserNotes([noteData, ...currentNotes]));
      setActiveSection("notes");

      try {
        const newNote = await createUserNote(resolvedUserId, notePayload);

        if (!newNote) {
          throw new Error("Supabase did not return the created note.");
        }

        replaceNoteById(localNoteId, newNote, setNotes, setSelectedNoteId);
        return true;
      } catch (error) {
        if (isConnectivityError(error)) {
          console.warn(
            "Failed to sync the new note to Supabase. Keeping the local note until the connection recovers.",
            error,
          );
          return true;
        }

        setNotes((currentNotes) => currentNotes.filter((note) => note.id !== localNoteId));
        throw error;
      }
    })();

    addNoteRequestRef.current = addNoteRequest;

    try {
      return await addNoteRequest;
    } finally {
      if (addNoteRequestRef.current === addNoteRequest) {
        addNoteRequestRef.current = null;
      }
    }
  }

  function openNote(noteId: string) {
    setSelectedNoteId(noteId);
  }

  function closeNote() {
    setSelectedNoteId(null);
  }

  function clearNotesSearch() {
    setNotesSearchQuery("");
  }

  function clearRevisionSearch() {
    setRevisionSearchQuery("");
  }

  function addRevision(input: { title: string; pinned: boolean }): boolean {
    const normalizedTitle = input.title.trim();

    if (!normalizedTitle) {
      return false;
    }

    const newRevision: RevisionItem = {
      id: createLocalOnlyRevisionId(),
      title: normalizedTitle,
      videos: 0,
      pinned: input.pinned,
      videoItems: [],
    };

    setRevisionItems((currentRevisionItems) => {
      if (newRevision.pinned) {
        return [newRevision, ...currentRevisionItems];
      }

      const pinnedCount = currentRevisionItems.filter((item) => item.pinned).length;
      return [
        ...currentRevisionItems.slice(0, pinnedCount),
        ...currentRevisionItems.slice(pinnedCount),
        newRevision,
      ];
    });
    setActiveSection("revision");
    setIsAddRevisionOpen(false);
    return true;
  }

  async function updateNote(
    noteId: string,
    updates: Partial<NoteCard>,
  ): Promise<boolean> {
    const existingNote = notes.find((note) => note.id === noteId);

    if (!existingNote) {
      throw new Error("The note you are editing could not be found.");
    }

    const meaningfulUpdates: Partial<NoteCard> = {};

    if (updates.subject !== undefined && updates.subject !== existingNote.subject) {
      meaningfulUpdates.subject = updates.subject;
    }

    if (updates.summary !== undefined && updates.summary !== existingNote.summary) {
      meaningfulUpdates.summary = updates.summary;
    }

    if (updates.contentHtml !== undefined && updates.contentHtml !== existingNote.contentHtml) {
      meaningfulUpdates.contentHtml = updates.contentHtml;
    }

    if (updates.colorKey !== undefined && updates.colorKey !== existingNote.colorKey) {
      meaningfulUpdates.colorKey = updates.colorKey;
    }

    if (updates.pinned !== undefined && updates.pinned !== existingNote.pinned) {
      meaningfulUpdates.pinned = updates.pinned;
    }

    if (!Object.keys(meaningfulUpdates).length) {
      return true;
    }

    const nowIso = new Date().toISOString();
    const normalizedUpdates: Partial<NoteCard> =
      meaningfulUpdates.colorKey !== undefined
        ? {
            ...meaningfulUpdates,
            accentClass: getNoteColorOption(meaningfulUpdates.colorKey).accentClass,
          }
        : meaningfulUpdates;
    const optimisticNote: NoteCard = {
      ...existingNote,
      ...normalizedUpdates,
      date: nowIso.slice(0, 10),
      updatedAt: nowIso,
    };

    setNotes((currentNotes) =>
      currentNotes.map((note) => (note.id === noteId ? optimisticNote : note)),
    );
    const mutationVersion = beginNoteMutation(noteMutationVersionsRef.current, noteId);

    if (isDemoMode) {
      return true;
    }

    if (isLocalOnlyNoteId(noteId)) {
      try {
        const createdNote = await createUserNote(resolvedUserId, optimisticNote);
        if (!createdNote) {
          throw new Error("Supabase did not return the created note.");
        }

        if (!isLatestNoteMutation(noteMutationVersionsRef.current, noteId, mutationVersion)) {
          return true;
        }

        replaceNoteById(noteId, createdNote, setNotes, setSelectedNoteId);
        return true;
      } catch (error) {
        console.error("Failed to sync local note:", error);
        return true;
      }
    }

    try {
      const updatedNote = await updateUserNote(optimisticNote, resolvedUserId, normalizedUpdates);
      if (!updatedNote) {
        throw new Error("Supabase did not return the updated note.");
      }

      if (!isLatestNoteMutation(noteMutationVersionsRef.current, noteId, mutationVersion)) {
        return true;
      }

      replaceNoteById(noteId, updatedNote, setNotes, setSelectedNoteId);
      return true;
    } catch (error) {
      if (!isLatestNoteMutation(noteMutationVersionsRef.current, noteId, mutationVersion)) {
        return true;
      }

      if (isMissingUserNoteError(error)) {
        try {
          const recreatedNote = await createUserNote(resolvedUserId, optimisticNote);
          if (!recreatedNote) {
            throw new Error("Supabase did not return the recreated note.");
          }

          if (!isLatestNoteMutation(noteMutationVersionsRef.current, noteId, mutationVersion)) {
            return true;
          }

          replaceNoteById(noteId, recreatedNote, setNotes, setSelectedNoteId);
          return true;
        } catch (recreateError) {
          if (isConnectivityError(recreateError)) {
            console.warn(
              "Failed to recreate the note in Supabase after a connectivity issue. Keeping the local note for now.",
              recreateError,
            );
            return true;
          }

          console.warn("Failed to recreate missing note:", recreateError);
        }
      }

      if (isConnectivityError(error)) {
        console.warn(
          "Failed to sync the updated note to Supabase. Keeping the local changes until the connection recovers.",
          error,
        );
        return true;
      }

      setNotes((currentNotes) =>
        currentNotes.map((note) => (note.id === noteId ? existingNote : note)),
      );
      console.warn("Failed to update note:", error);
      throw error;
    }
  }

  async function deleteNote(noteId: string): Promise<boolean> {
    const existingNote = notes.find((note) => note.id === noteId);
    const existingIndex = notes.findIndex((note) => note.id === noteId);

    if (!existingNote) {
      throw new Error("The note you are trying to delete could not be found.");
    }

    if (!confirmDeleteNote(existingNote.subject)) {
      return false;
    }

    setNotes((currentNotes) => currentNotes.filter((note) => note.id !== noteId));
    setSelectedNoteId((currentNoteId) => (currentNoteId === noteId ? null : currentNoteId));

    if (isDemoMode || isLocalOnlyNoteId(noteId)) {
      return true;
    }

    try {
      const success = await deleteUserNote(noteId, resolvedUserId);
      if (!success) {
        throw new Error("Supabase did not confirm the note deletion.");
      }
      return true;
    } catch (error) {
      console.error("Failed to delete note:", error);
      // Revert the optimistic update
      setNotes((currentNotes) => {
        const newNotes = [...currentNotes];
        const safeIndex = existingIndex >= 0 ? Math.min(existingIndex, newNotes.length) : 0;
        newNotes.splice(safeIndex, 0, existingNote);
        return newNotes;
      });
      if (typeof window !== "undefined") {
        window.alert("Your note could not be deleted from Supabase. Make sure NOTES_USER_ID matches a real users.id.");
      }
      throw error;
    }
  }

  function toggleRevisionPin(revisionId: string, pinned: boolean) {
    setRevisionItems((currentRevisionItems) => {
      const targetRevision = currentRevisionItems.find((item) => item.id === revisionId);

      if (!targetRevision || targetRevision.pinned === pinned) {
        return currentRevisionItems;
      }

      const updatedRevisionItems = currentRevisionItems.map((item) =>
        item.id === revisionId ? { ...item, pinned } : item,
      );
      const updatedRevision = updatedRevisionItems.find((item) => item.id === revisionId);

      if (!updatedRevision) {
        return updatedRevisionItems;
      }

      const remainingRevisionItems = updatedRevisionItems.filter((item) => item.id !== revisionId);

      if (pinned) {
        return [updatedRevision, ...remainingRevisionItems];
      }

      const pinnedCount = remainingRevisionItems.filter((item) => item.pinned).length;
      return [
        ...remainingRevisionItems.slice(0, pinnedCount),
        updatedRevision,
        ...remainingRevisionItems.slice(pinnedCount),
      ];
    });
  }

  function toggleRevisionVideoPin(revisionId: string, videoId: string, pinned: boolean) {
    setRevisionItems((currentRevisionItems) =>
      currentRevisionItems.map((item) => {
        if (item.id !== revisionId) {
          return item;
        }

        const currentVideos = getRevisionPlaylistVideos(item);
        const targetVideo = currentVideos.find((video) => video.id === videoId);

        if (!targetVideo || Boolean(targetVideo.pinned) === pinned) {
          return item;
        }

        const videoItems = orderRevisionVideosForDisplay(
          currentVideos.map((video) =>
            video.id === videoId ? { ...video, pinned } : video,
          ),
        );

        return {
          ...item,
          videos: videoItems.length,
          videoItems,
        };
      }),
    );
  }

  function renameRevision(revisionId: string, title: string, pinned?: boolean) {
    const normalizedTitle = title.trim();

    if (!normalizedTitle) {
      return;
    }

    setRevisionItems((currentRevisionItems) => {
      const targetRevision = currentRevisionItems.find((item) => item.id === revisionId);

      if (!targetRevision) {
        return currentRevisionItems;
      }

      const nextPinned = pinned ?? targetRevision.pinned;

      if (targetRevision.title === normalizedTitle && targetRevision.pinned === nextPinned) {
        return currentRevisionItems;
      }

      if (targetRevision.pinned === nextPinned) {
        return currentRevisionItems.map((item) =>
          item.id === revisionId ? { ...item, title: normalizedTitle, pinned: nextPinned } : item,
        );
      }

      const updatedRevision = {
        ...targetRevision,
        title: normalizedTitle,
        pinned: nextPinned,
      };
      const remainingRevisionItems = currentRevisionItems.filter((item) => item.id !== revisionId);

      if (nextPinned) {
        return [updatedRevision, ...remainingRevisionItems];
      }

      const pinnedCount = remainingRevisionItems.filter((item) => item.pinned).length;
      return [
        ...remainingRevisionItems.slice(0, pinnedCount),
        updatedRevision,
        ...remainingRevisionItems.slice(pinnedCount),
      ];
    });
  }

  function deleteRevision(revisionId: string) {
    setRevisionItems((currentRevisionItems) =>
      currentRevisionItems.filter((item) => item.id !== revisionId),
    );
  }

  function renameRevisionVideo(revisionId: string, videoId: string, title: string) {
    const normalizedTitle = title.trim();

    if (!normalizedTitle) {
      return;
    }

    setRevisionItems((currentRevisionItems) =>
      currentRevisionItems.map((item) => {
        if (item.id !== revisionId) {
          return item;
        }

        const videoItems = getRevisionPlaylistVideos(item).map((video) =>
          video.id === videoId ? { ...video, title: normalizedTitle } : video,
        );

        return {
          ...item,
          videos: videoItems.length,
          videoItems,
        };
      }),
    );
  }

  function deleteRevisionVideo(revisionId: string, videoId: string) {
    setRevisionItems((currentRevisionItems) =>
      currentRevisionItems.map((item) => {
        if (item.id !== revisionId) {
          return item;
        }

        const videoItems = getRevisionPlaylistVideos(item).filter((video) => video.id !== videoId);

        return {
          ...item,
          videos: videoItems.length,
          videoItems,
        };
      }),
    );
  }

  return {
    addNote,
    addRevision,
    activeSection,
    closeAddNoteModal,
    closeAddRevisionModal,
    closeNote,
    clearRevisionSearch,
    deleteRevision,
    deleteRevisionVideo,
    deleteNote,
    isAddNoteOpen,
    isAddRevisionOpen,
    isLoading,
    notes,
    notesSearchQuery,
    notesStatusMessage,
    notesSetupMessage,
    openNote,
    openAddNoteModal,
    openAddRevisionModal,
    clearNotesSearch,
    revisionSearchQuery,
    selectedNote,
    setActiveSection,
    setNotesSearchQuery,
    setRevisionSearchQuery,
    showFloatingAction,
    renameRevision,
    renameRevisionVideo,
    toggleRevisionPin,
    toggleRevisionVideoPin,
    updateNote,
    visibleNotes,
    visibleRevision,
  };
}

function createLocalOnlyNoteId() {
  return `${LOCAL_ONLY_NOTE_ID_PREFIX}${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`}`;
}

function createLocalOnlyRevisionId() {
  return `${LOCAL_ONLY_REVISION_ID_PREFIX}${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`}`;
}

function isLocalOnlyNoteId(noteId: string) {
  return noteId.startsWith(LOCAL_ONLY_NOTE_ID_PREFIX);
}

function beginNoteMutation(noteMutationVersions: Map<string, number>, noteId: string) {
  const nextVersion = (noteMutationVersions.get(noteId) ?? 0) + 1;
  noteMutationVersions.set(noteId, nextVersion);
  return nextVersion;
}

function isLatestNoteMutation(
  noteMutationVersions: Map<string, number>,
  noteId: string,
  mutationVersion: number,
) {
  return noteMutationVersions.get(noteId) === mutationVersion;
}

function replaceNoteById(
  noteId: string,
  replacementNote: NoteCard,
  setNotes: React.Dispatch<React.SetStateAction<NoteCard[]>>,
  setSelectedNoteId: React.Dispatch<React.SetStateAction<string | null>>,
) {
  setNotes((currentNotes) =>
    currentNotes.map((note) => (note.id === noteId ? replacementNote : note)),
  );
  setSelectedNoteId((currentNoteId) =>
    currentNoteId === noteId ? replacementNote.id : currentNoteId,
  );
}

function confirmDeleteNote(subject: string) {
  if (typeof window === "undefined") {
    return true;
  }

  const normalizedSubject = subject.trim() || "this note";

  return window.confirm(`Do you really want to delete "${normalizedSubject}"? This action cannot be undone.`);
}
