"use client";

import {
  type CSSProperties,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
  type ReactNode,
} from "react";

import { isSupabaseConfigured } from "@/src/lib/supabase";
import { AcademyNavigation } from "@/src/navigation/academy-navigation";
import { useAcademyDashboardController } from "@/src/controller/use-academy-dashboard-controller";
import {
  getRevisionPlaylistVideos,
  getRevisionVideoCount,
  noteColorOptions,
  type AcademyData,
  type NoteColorKey,
  type NoteCard,
  type RevisionItem,
  type RevisionVideo,
} from "@/src/store/academy-store";
import { summarizeNoteHtml } from "@/src/lib/note-html";

type AcademyDashboardProps = {
  data: AcademyData;
  userId: string | null;
};

const TITLE_CHARACTER_LIMIT = 20;

function PushPin({
  active,
  onClick,
  className = "",
  hoverClassName = "hover:bg-slate-100",
  activeClassName = "text-red-500",
  inactiveClassName = "text-slate-300 hover:text-slate-400",
  activeLabel = "Unpin note",
  inactiveLabel = "Pin note",
}: {
  active: boolean;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  className?: string;
  hoverClassName?: string;
  activeClassName?: string;
  inactiveClassName?: string;
  activeLabel?: string;
  inactiveLabel?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-full transition-colors ${
        active ? activeClassName : inactiveClassName
      } ${hoverClassName} ${className}`}
      aria-label={active ? activeLabel : inactiveLabel}
      aria-pressed={active}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="currentColor"
        className="pointer-events-none h-[1.15rem] w-[1.15rem] rotate-45 transition-transform"
      >
        {active ? (
          <path d="M16 9V4h1c.55 0 1-.45 1-1s-.45-1-1-1H7c-.55 0-1 .45-1 1s.45 1 1 1h1v5c0 1.66-1.34 3-3 3v2h5.97v7l1 1 1-1v-7H19v-2c-1.66 0-3-1.34-3-3z" />
        ) : (
          <path d="M14 4v5c0 1.12.37 2.16 1 3H9c.65-.86 1-1.9 1-3V4h4m3-2H7c-.55 0-1 .45-1 1s.45 1 1 1h1v5c0 1.66-1.34 3-3 3v2h5.97v7l1 1 1-1v-7H19v-2c-1.66 0-3-1.34-3-3V4h1c.55 0 1-.45 1-1s-.45-1-1-1z" />
        )}
      </svg>
    </button>
  );
}

function TrashBin({
  onClick,
}: {
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative flex h-8 w-8 items-center justify-center rounded-full text-slate-950 transition-colors hover:bg-slate-100 cursor-pointer"
      aria-label="Delete note"
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        className="pointer-events-none h-[1.15rem] w-[1.15rem]"
      >
        <path
          fill="currentColor"
          d="M9.15 3.35h5.7a1.95 1.95 0 0 1 1.95 1.95V6h1.88a1.6 1.6 0 0 1 1.6 1.6v1.28H3.72V7.6A1.6 1.6 0 0 1 5.32 6H7.2v-.7a1.95 1.95 0 0 1 1.95-1.95Zm-.35 2.65h6.4v-.53a.62.62 0 0 0-.62-.62H9.42a.62.62 0 0 0-.62.62V6Z"
        />
        <path
          fill="currentColor"
          d="M5.25 10.25h13.5l-1.02 9.18a2.18 2.18 0 0 1-2.17 1.94H8.44a2.18 2.18 0 0 1-2.17-1.94l-1.02-9.18Z"
        />
        <path stroke="#fff" strokeWidth="1.55" strokeLinecap="round" d="M8.55 12.45 8.9 17.6" />
        <path stroke="#fff" strokeWidth="1.55" strokeLinecap="round" d="M12 12.25v5.55" />
        <path stroke="#fff" strokeWidth="1.55" strokeLinecap="round" d="M15.45 12.45 15.1 17.6" />
      </svg>
    </button>
  );
}

function FloatingActionButton({
  onClick,
  label,
}: {
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="fixed right-4 bottom-[calc(env(safe-area-inset-bottom)+1rem)] z-40 flex h-14 w-14 items-center justify-center rounded-full border border-white/70 bg-slate-900 text-white shadow-[0_24px_55px_rgba(15,23,42,0.28)] ring-4 ring-white/55 transition hover:-translate-y-0.5 hover:bg-slate-800 sm:right-6 sm:bottom-12 sm:h-16 sm:w-16"
    >
      <svg
        aria-hidden
        viewBox="0 0 24 24"
        className="h-6 w-6 sm:h-7 sm:w-7"
        fill="none"
      >
        <path d="M12 5v14" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M5 12h14" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    </button>
  );
}

function summarizeHtml(html: string) {
  return summarizeNoteHtml(html);
}

function getNotePersistenceErrorMessage(action: "create" | "save" | "delete", error?: unknown) {
  const rawMessage = error instanceof Error ? error.message : "";

  if (!isSupabaseConfigured()) {
    return "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local, then restart the dev server.";
  }

  if (
    rawMessage.includes("Failed to fetch") ||
    rawMessage.includes("NetworkError") ||
    rawMessage.includes("Load failed")
  ) {
    return "The note could not reach Supabase just now. Your latest changes are still kept locally, and you can try again in a moment.";
  }

  if (
    rawMessage.includes("Run ansverse/supabase-schema.sql") ||
    rawMessage.includes("user_notes table does not match this app")
  ) {
    return "Your Supabase user_notes table is out of date. Run ansverse/supabase-schema.sql in the Supabase SQL editor, then retry.";
  }

  if (rawMessage.includes("42501") || rawMessage.includes("row-level security policy")) {
    return "Supabase is rejecting note writes because of a row-level security policy on user_notes.";
  }

  if (
    rawMessage.includes("23503") ||
    rawMessage.includes("foreign key constraint") ||
    rawMessage.includes("notes_user_id_fkey")
  ) {
    return "NOTES_USER_ID is not a valid row in public.users. Point NOTES_USER_ID at a real users.id and restart the dev server.";
  }

  if (rawMessage) {
    return rawMessage;
  }

  switch (action) {
    case "create":
      return "Your note could not be created in Supabase. Make sure NOTES_USER_ID matches a real users.id.";
    case "delete":
      return "Your note could not be deleted from Supabase. Make sure NOTES_USER_ID matches a real users.id.";
    case "save":
    default:
      return "Your note could not be saved to Supabase. Make sure NOTES_USER_ID matches a real users.id.";
  }
}

function showNoteAlert(message: string) {
  if (typeof window !== "undefined") {
    window.alert(message);
  }
}

const leftToRightTextStyle: CSSProperties = {
  direction: "ltr",
  textAlign: "left",
  unicodeBidi: "plaintext",
};

const noteEditorTextStyle: CSSProperties = {
  ...leftToRightTextStyle,
  maxWidth: "100%",
  overflowWrap: "anywhere",
  overflowX: "hidden",
};

function AddNoteToolbarButton({
  title,
  active = false,
  onClick,
  onMouseDown,
  children,
  disabled = false,
}: {
  title: string;
  active?: boolean;
  onClick?: () => void;
  onMouseDown?: (event: MouseEvent<HTMLButtonElement>) => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      onMouseDown={onMouseDown}
      disabled={disabled}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: 40,
        height: 40,
        borderRadius: 10,
        border: active
          ? "1.5px solid rgba(96,165,250,0.34)"
          : "1.5px solid rgba(148,163,184,0.24)",
        background: active ? "#eff6ff" : "#ffffff",
        color: active ? "#0f172a" : "#475569",
        cursor: disabled ? "not-allowed" : "pointer",
        boxShadow: active ? "0 6px 14px rgba(59,130,246,0.08)" : "0 1px 2px rgba(15,23,42,0.04)",
        transition: "all 0.15s",
        opacity: disabled ? 0.45 : 1,
      }}
    >
      {children}
    </button>
  );
}

function AddNoteToolbarDivider() {
  return (
    <div
      style={{
        width: 1,
        height: 24,
        background: "rgba(148,163,184,0.24)",
        margin: "0 4px",
      }}
    />
  );
}


type InlineStyleMap = Partial<Record<string, string>>;

function placeCaretAtEnd(element: HTMLDivElement) {
  const selection = window.getSelection();

  if (!selection) {
    return;
  }

  const range = document.createRange();
  range.selectNodeContents(element);
  range.collapse(false);
  selection.removeAllRanges();
  selection.addRange(range);
}

function AddNoteModal({
  isOpen,
  onClose,
  onSubmit,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (input: {
    subject: string;
    summary: string;
    contentHtml: string;
    colorKey: NoteColorKey;
    pinned: boolean;
  }) => Promise<boolean>;
}) {
  const COLOR_OPTIONS: Array<{
    key: NoteColorKey;
    label: string;
    accent: string;
    ring: string;
    surface: string;
    border: string;
  }> = [

    { key: "white", label: "White", accent: "#ffffff", ring: "#e2e8f0", surface: "#ffffff", border: "#e2e8f0" },
    { key: "green", label: "Mint", accent: "#dcfce7", ring: "#86efac", surface: "#f0fdf4", border: "#bbf7d0" },
    { key: "sky", label: "Blue", accent: "#dbeafe", ring: "#93c5fd", surface: "#eff6ff", border: "#bfdbfe" },
    { key: "pink", label: "Pink", accent: "#fce7f3", ring: "#f9a8d4", surface: "#fdf2f8", border: "#fbcfe8" },
    { key: "peach", label: "Peach", accent: "#ffedd5", ring: "#fdba74", surface: "#fff7ed", border: "#fed7aa" },
    { key: "lavender", label: "Rose", accent: "#ffe4e6", ring: "#fda4af", surface: "#fff1f2", border: "#fecdd3" },
  ];

  const TITLE_LIMIT = 15;
  const addNoteTextColorOptions = editorInkColorOptions;
  const defaultAddNoteTextColor =
    addNoteTextColorOptions[0]?.value ?? editorInkColorOptions[0].value;

  const [colorKey, setColorKey] = useState<NoteColorKey>("white");
  const [title, setTitle] = useState("");
  const [pinned, setPinned] = useState(false);
  const [bold, setBold] = useState(false);
  const [italic, setItalic] = useState(false);
  const [underline, setUnderline] = useState(false);
  const [unorderedList, setUnorderedList] = useState(false);
  const [orderedList, setOrderedList] = useState(false);
  const [align, setAlign] = useState<"left" | "center" | "right">("left");
  const [textColor, setTextColor] = useState(defaultAddNoteTextColor);
  const [showPalette, setShowPalette] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const editorRef = useRef<HTMLDivElement | null>(null);
  const isSubmittingRef = useRef(false);
  const titleRef = useRef<HTMLInputElement | null>(null);
  const savedRangeRef = useRef<Range | null>(null);

  const color = COLOR_OPTIONS.find((option) => option.key === colorKey) ?? COLOR_OPTIONS[0];
  const remaining = TITLE_LIMIT - title.length;
  const overLimit = remaining < 0;
  const canSave = title.trim().length > 0 && !overLimit && !isSubmitting;

  function resetDraft() {
    setColorKey("white");
    setTitle("");
    setPinned(false);
    setBold(false);
    setItalic(false);
    setUnderline(false);
    setUnorderedList(false);
    setOrderedList(false);
    setAlign("left");
    setTextColor(defaultAddNoteTextColor);
    setShowPalette(false);
    setIsVisible(false);
    isSubmittingRef.current = false;
    setIsSubmitting(false);
    savedRangeRef.current = null;
    if (editorRef.current) {
      editorRef.current.innerHTML = "";
    }
  }

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    if (editorRef.current && !editorRef.current.innerHTML.trim()) {
      editorRef.current.innerHTML = "<p><br></p>";
    }

    document.execCommand("styleWithCSS", false, "true");
    document.execCommand("defaultParagraphSeparator", false, "p");

    requestAnimationFrame(() => setIsVisible(true));
    const focusTimer = window.setTimeout(() => {
      titleRef.current?.focus();
    }, 120);

    return () => {
      window.clearTimeout(focusTimer);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const previousHtmlOverflow = document.documentElement.style.overflow;
    const previousBodyOverflow = document.body.style.overflow;

    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";

    return () => {
      document.documentElement.style.overflow = previousHtmlOverflow;
      document.body.style.overflow = previousBodyOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handleEscapeKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
        event.preventDefault();
        saveModalFromShortcut();
        return;
      }

      if (event.key !== "Escape" || isSubmittingRef.current) {
        return;
      }

      event.preventDefault();
      closeModalFromEscape();
    }

    document.addEventListener("keydown", handleEscapeKey);
    return () => {
      document.removeEventListener("keydown", handleEscapeKey);
    };
  }, [isOpen]);

  function handleClose(force = false) {
    if (isSubmittingRef.current && !force) {
      return;
    }

    setIsVisible(false);
    window.setTimeout(() => {
      resetDraft();
      onClose();
    }, 250);
  }

  const closeModalFromEscape = useEffectEvent(() => {
    handleClose();
  });
  const saveModalFromShortcut = useEffectEvent(() => {
    void handleSave();
  });

  function saveRange() {
    const selection = window.getSelection();

    if (!selection || !selection.rangeCount) {
      return;
    }

    const nextRange = selection.getRangeAt(0);

    if (!editorRef.current?.contains(nextRange.commonAncestorContainer)) {
      return;
    }

    savedRangeRef.current = nextRange.cloneRange();
  }

  function restoreRange() {
    if (!editorRef.current) {
      return;
    }

    editorRef.current.focus();

    if (!savedRangeRef.current) {
      return;
    }

    const { startContainer, endContainer } = savedRangeRef.current;

    if (!editorRef.current.contains(startContainer) || !editorRef.current.contains(endContainer)) {
      savedRangeRef.current = null;
      return;
    }

    const selection = window.getSelection();

    if (!selection) {
      return;
    }

    selection.removeAllRanges();
    selection.addRange(savedRangeRef.current);
  }

  function exec(command: string, value?: string) {
    ensureEditorSelection();
    document.execCommand(command, false, value);
    editorRef.current?.focus();
    saveRange();
    syncFormat();
  }

  function syncFormat() {
    const selection = window.getSelection();
    const activeRange =
      selection && selection.rangeCount ? selection.getRangeAt(0) : null;

    if (!activeRange || !editorRef.current?.contains(activeRange.commonAncestorContainer)) {
      setBold(false);
      setItalic(false);
      setUnderline(false);
      setUnorderedList(false);
      setOrderedList(false);
      setAlign("left");
      return;
    }

    const formattingContext = getSelectionFormattingContext(editorRef.current);

    if (!formattingContext) {
      setBold(false);
      setItalic(false);
      setUnderline(false);
      setUnorderedList(false);
      setOrderedList(false);
      setAlign("left");
      return;
    }

    setBold(queryCommandStateWithinEditor(editorRef.current, "bold"));
    setItalic(queryCommandStateWithinEditor(editorRef.current, "italic"));
    setUnderline(queryCommandStateWithinEditor(editorRef.current, "underline"));
    setUnorderedList(queryCommandStateWithinEditor(editorRef.current, "insertUnorderedList"));
    setOrderedList(queryCommandStateWithinEditor(editorRef.current, "insertOrderedList"));
    setAlign(formattingContext.align);
  }

  function applyTextColor(hex: string) {
    ensureEditorSelection();
    document.execCommand("styleWithCSS", false, "true");
    document.execCommand("foreColor", false, hex);
    setTextColor(hex);
    setShowPalette(false);
    saveRange();
    editorRef.current?.focus();
  }

  function ensureEditorSelection() {
    if (!editorRef.current) {
      return;
    }

    if (!editorRef.current.innerHTML.trim()) {
      editorRef.current.innerHTML = "<p><br></p>";
    }

    restoreRange();

    const selection = window.getSelection();
    const hasEditorRange =
      selection &&
      selection.rangeCount > 0 &&
      editorRef.current.contains(selection.getRangeAt(0).commonAncestorContainer);

    if (!hasEditorRange) {
      placeCaretAtEnd(editorRef.current);
      saveRange();
    }
  }

  function runToolbarCommand(
    event: MouseEvent<HTMLButtonElement>,
    command: string,
  ) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    setShowPalette(false);
    exec(command);
  }

  function toggleTextPalette(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    ensureEditorSelection();
    saveRange();
    setShowPalette((current) => !current);
  }

  async function handleSave() {
    if (!canSave || isSubmittingRef.current) {
      return;
    }

    const normalizedTitle = title.trim();
    const content = sanitizeNoteEditorHtml(editorRef.current?.innerHTML ?? "");
    const summary = summarizeHtml(content) || normalizedTitle;

    isSubmittingRef.current = true;
    setIsSubmitting(true);

    try {
      const didSave = await onSubmit({
        subject: normalizedTitle,
        summary,
        contentHtml: content,
        colorKey,
        pinned,
      });

      if (!didSave) {
        isSubmittingRef.current = false;
        setIsSubmitting(false);
        return;
      }

      handleClose(true);
    } catch (error) {
      showNoteAlert(getNotePersistenceErrorMessage("create", error));
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  if (!isOpen) return null;

  const boldIcon = (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 12a4 4 0 0 0 0-8H6v8" />
      <path d="M15 20a4 4 0 0 0 0-8H6v8Z" />
    </svg>
  );
  const italicIcon = (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="19" y1="4" x2="10" y2="4" />
      <line x1="14" y1="20" x2="5" y2="20" />
      <line x1="15" y1="4" x2="9" y2="20" />
    </svg>
  );
  const underlineIcon = (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 4v6a6 6 0 0 0 12 0V4" />
      <line x1="4" y1="20" x2="20" y2="20" />
    </svg>
  );
  const bulletIcon = <NoteToolbarBulletListIcon />;
  const numberedIcon = <NoteToolbarNumberedListIcon />;
  const alignLeftIcon = (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="21" y1="6" x2="3" y2="6" />
      <line x1="15" y1="12" x2="3" y2="12" />
      <line x1="17" y1="18" x2="3" y2="18" />
    </svg>
  );
  const alignCenterIcon = (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="21" y1="6" x2="3" y2="6" />
      <line x1="17" y1="12" x2="7" y2="12" />
      <line x1="19" y1="18" x2="5" y2="18" />
    </svg>
  );
  const alignRightIcon = (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="21" y1="6" x2="3" y2="6" />
      <line x1="21" y1="12" x2="9" y2="12" />
      <line x1="21" y1="18" x2="7" y2="18" />
    </svg>
  );

  return (
    <div
      onClick={() => handleClose()}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
        background: isVisible ? "rgba(15,23,42,0.45)" : "rgba(15,23,42,0)",
        backdropFilter: isVisible ? "blur(12px) saturate(1.8)" : "none",
        transition: "background 0.25s, backdrop-filter 0.25s",
      }}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 920,
          maxHeight: "calc(100vh - 2rem)",
          display: "flex",
          flexDirection: "column",
          borderRadius: 24,
          background: "#ffffff",
          border: "1px solid rgba(148,163,184,0.2)",
          boxShadow: "0 40px 120px rgba(15,23,42,0.2)",
          overflow: "hidden",
          transform: isVisible ? "scale(1) translateY(0)" : "scale(0.96) translateY(16px)",
          opacity: isVisible ? 1 : 0,
          transition:
            "transform 0.28s cubic-bezier(0.22,1,0.36,1),opacity 0.22s ease",
        }}
      >
        <div
          style={{
            height: 3,
            width: "100%",
            background: "linear-gradient(90deg,#e2e8f0,#f8fafc 45%,#e2e8f0)",
          }}
        />

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "20px 26px 16px",
            borderBottom: "1px solid rgba(148,163,184,0.18)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#64748b"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
            </div>
            <div>
              <h2
                style={{
                  margin: 0,
                  fontSize: 21,
                  fontWeight: 800,
                  color: "#0f172a",
                  letterSpacing: "-0.02em",
                }}
              >
                New Note
              </h2>
              <p
                style={{
                  margin: 0,
                  fontSize: 10,
                  fontWeight: 600,
                  letterSpacing: "0.18em",
                  color: "rgba(71,85,105,0.6)",
                  textTransform: "uppercase",
                }}
              >
                Create &amp; capture
              </p>
            </div>
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            <button
              type="button"
              onClick={() => handleClose()}
              disabled={isSubmitting}
              aria-label="Close"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 36,
                height: 36,
                borderRadius: "50%",
                background: "rgba(148,163,184,0.1)",
                color: "#64748b",
                cursor: isSubmitting ? "not-allowed" : "pointer",
                opacity: isSubmitting ? 0.45 : 1,
                border: "none",
                transition: "background 0.2s, color 0.2s",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "rgba(148,163,184,0.2)";
                e.currentTarget.style.color = "#0f172a";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "rgba(148,163,184,0.1)";
                e.currentTarget.style.color = "#64748b";
              }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>
        </div>

        <div
          style={{ flex: "none", height: 480, overflowY: "auto", display: "flex", flexDirection: "column" }}
          onClick={() => setShowPalette(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              padding: "10px 16px",
              borderBottom: "1px solid rgba(148,163,184,0.18)",
              background: "#f8fafc",
              flexShrink: 0,
            }}
          >
            <div
              className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"
            >
              <div
                className="flex items-center gap-1.5 overflow-x-auto sm:min-w-0 sm:flex-1 sm:overflow-visible"
                style={{
                  scrollbarWidth: "none",
                  WebkitOverflowScrolling: "touch",
                }}
              >
                <AddNoteToolbarButton
                  title="Bold"
                  active={bold}
                  onMouseDown={(event) => runToolbarCommand(event, "bold")}
                  disabled={isSubmitting}
                >
                  {boldIcon}
                </AddNoteToolbarButton>
                <AddNoteToolbarButton
                  title="Italic"
                  active={italic}
                  onMouseDown={(event) => runToolbarCommand(event, "italic")}
                  disabled={isSubmitting}
                >
                  {italicIcon}
                </AddNoteToolbarButton>
                <AddNoteToolbarButton
                  title="Underline"
                  active={underline}
                  onMouseDown={(event) => runToolbarCommand(event, "underline")}
                  disabled={isSubmitting}
                >
                  {underlineIcon}
                </AddNoteToolbarButton>
                <AddNoteToolbarDivider />

                <div style={{ position: "relative" }}>
                  <button
                    type="button"
                    title="Text color"
                    onMouseDown={toggleTextPalette}
                    disabled={isSubmitting}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 2,
                      width: 40,
                      height: 40,
                      borderRadius: 10,
                      border: `1.5px solid ${
                        showPalette ? "rgba(96,165,250,0.34)" : "rgba(148,163,184,0.24)"
                      }`,
                      background: showPalette ? "#eff6ff" : "#ffffff",
                      color: textColor,
                      cursor: isSubmitting ? "not-allowed" : "pointer",
                      boxShadow: showPalette ? "0 6px 14px rgba(59,130,246,0.08)" : "0 1px 2px rgba(15,23,42,0.04)",
                      opacity: isSubmitting ? 0.45 : 1,
                    }}
                  >
                    <span
                      style={{
                        display: "flex",
                        alignItems: "flex-end",
                        gap: "1px",
                        fontWeight: 900,
                        fontSize: "15px",
                        lineHeight: 1,
                      }}
                    >
                      <span>A</span>
                      <span style={{ fontSize: "12px" }}>a</span>
                    </span>
                  </button>
                </div>

                <AddNoteToolbarDivider />
                <AddNoteToolbarButton
                  title="Bullet list"
                  active={unorderedList}
                  onMouseDown={(event) => runToolbarCommand(event, "insertUnorderedList")}
                  disabled={isSubmitting}
                >
                  {bulletIcon}
                </AddNoteToolbarButton>
                <AddNoteToolbarButton
                  title="Numbered list"
                  active={orderedList}
                  onMouseDown={(event) => runToolbarCommand(event, "insertOrderedList")}
                  disabled={isSubmitting}
                >
                  {numberedIcon}
                </AddNoteToolbarButton>
                <AddNoteToolbarDivider />
                <AddNoteToolbarButton
                  title="Align left"
                  active={align === "left"}
                  onMouseDown={(event) => runToolbarCommand(event, "justifyLeft")}
                  disabled={isSubmitting}
                >
                  {alignLeftIcon}
                </AddNoteToolbarButton>
                <AddNoteToolbarButton
                  title="Align center"
                  active={align === "center"}
                  onMouseDown={(event) => runToolbarCommand(event, "justifyCenter")}
                  disabled={isSubmitting}
                >
                  {alignCenterIcon}
                </AddNoteToolbarButton>
                <AddNoteToolbarButton
                  title="Align right"
                  active={align === "right"}
                  onMouseDown={(event) => runToolbarCommand(event, "justifyRight")}
                  disabled={isSubmitting}
                >
                  {alignRightIcon}
                </AddNoteToolbarButton>
                <AddNoteToolbarDivider />
                <button
                  type="button"
                  onClick={() => setPinned((current) => !current)}
                  disabled={isSubmitting}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 5,
                    padding: "0 13px",
                    height: 40,
                    borderRadius: 10,
                    fontSize: 12,
                    fontWeight: 600,
                    border: pinned
                      ? "1.5px solid rgba(96,165,250,0.34)"
                      : "1.5px solid rgba(148,163,184,0.24)",
                    background: pinned ? "#eff6ff" : "#ffffff",
                    color: pinned ? "#0369a1" : "#475569",
                    cursor: isSubmitting ? "not-allowed" : "pointer",
                    boxShadow: pinned ? "0 6px 14px rgba(59,130,246,0.08)" : "0 1px 2px rgba(15,23,42,0.04)",
                    opacity: isSubmitting ? 0.45 : 1,
                  }}
                >
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  {pinned ? "Pinned" : "Pin"}
                </button>
              </div>

              {showPalette ? (
                <div
                  className="hidden shrink-0 sm:grid"
                  style={{
                    gridTemplateColumns: "repeat(5, 1fr)",
                    gap: 8,
                    marginLeft: 16,
                  }}
                >
                  {addNoteTextColorOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => applyTextColor(option.value)}
                      style={{
                        width: 18,
                        height: 18,
                        borderRadius: "999px",
                        background: option.value,
                        border:
                          option.value === textColor
                            ? "2px solid #0f172a"
                            : "1px solid rgba(148,163,184,0.28)",
                        cursor: "pointer",
                        padding: 0,
                        boxShadow:
                          option.value === textColor
                            ? "0 0 0 2px rgba(255,255,255,0.95)"
                            : "none",
                      }}
                      title={option.label}
                      aria-label={`Select ${option.label} note text color`}
                    />
                  ))}
                </div>
              ) : null}
            </div>

            {showPalette ? (
              <div
                className="mt-2 flex items-center gap-2 overflow-x-auto sm:hidden"
                style={{
                  scrollbarWidth: "none",
                  WebkitOverflowScrolling: "touch",
                }}
              >
                {addNoteTextColorOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => applyTextColor(option.value)}
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: "999px",
                      background: option.value,
                      border:
                        option.value === textColor
                          ? "2px solid #0f172a"
                          : "1px solid rgba(148,163,184,0.28)",
                      cursor: "pointer",
                      padding: 0,
                      flex: "0 0 auto",
                      boxShadow:
                        option.value === textColor
                          ? "0 0 0 2px rgba(255,255,255,0.95)"
                          : "none",
                    }}
                    title={option.label}
                    aria-label={`Select ${option.label} note text color`}
                  />
                ))}
              </div>
            ) : null}
          </div>

          <div style={{ flex: 1, padding: "22px 30px 28px", display: "flex", flexDirection: "column" }}>
          <div style={{ marginBottom: 22 }}>
            <div style={{ position: "relative" }}>
              <input
                ref={titleRef}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={TITLE_LIMIT + 5}
                placeholder="Note title..."
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: "13px 52px 13px 16px",
                  borderRadius: 14,
                  border: `1.5px solid ${overLimit ? "rgba(244,63,94,0.5)" : "#dbe4f0"}`,
                  background: "#ffffff",
                  color: "#0f172a",
                  fontSize: 16,
                  fontWeight: 700,
                  outline: "none",
                  fontFamily: "inherit",
                  boxShadow: "0 1px 2px rgba(15,23,42,0.04)",
                  caretColor: "#0f172a",
                }}
              />
              <span
                style={{
                  position: "absolute",
                  right: 13,
                  top: "50%",
                  transform: "translateY(-50%)",
                  fontSize: 10,
                  fontWeight: 700,
                  color: overLimit
                    ? "#f43f5e"
                    : remaining <= 10
                      ? "#f59e0b"
                      : "rgba(15,23,42,0.35)",
                  pointerEvents: "none",
                }}
              >
                {remaining}
              </span>
            </div>
            {overLimit ? (
              <p
                style={{
                  margin: "8px 2px 0",
                  fontSize: 11,
                  fontWeight: 600,
                  color: "#f43f5e",
                }}
              >
                Title cannot exceed 15 characters.
              </p>
            ) : null}
          </div>

          <div
            style={{
              borderRadius: 18,
              border: `1px solid ${color.border}`,
              background: color.surface,
              overflow: "hidden",
              transition: "background 0.2s, border 0.2s",
              display: "flex",
              flexDirection: "column",
              flex: 1,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-start",
                gap: 8,
                padding: "16px 18px 0",
                flexWrap: "wrap",
              }}
            >
              {COLOR_OPTIONS.map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => setColorKey(option.key)}
                  aria-label={`Select ${option.label} note color`}
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: "50%",
                    background: option.accent,
                    border:
                      option.key === colorKey
                        ? "2px solid #0f172a"
                        : `1px solid ${option.ring}`,
                    boxShadow:
                      option.key === colorKey
                        ? "0 0 0 2px rgba(255,255,255,0.82)"
                        : "none",
                    cursor: "pointer",
                    transition: "all 0.2s",
                    padding: 0,
                  }}
                />
              ))}
            </div>
            <div
              ref={editorRef}
              contentEditable
              suppressContentEditableWarning
              dir="ltr"
              onKeyUp={() => {
                syncFormat();
                saveRange();
              }}
              onMouseUp={() => {
                syncFormat();
                saveRange();
              }}
              data-placeholder="Start writing your note..."
              style={{
                flex: "none",
                minHeight: 280,
                padding: "14px 22px 60px",
                color: "#0f172a",
                fontSize: 15,
                lineHeight: 1.9,
                outline: "none",
                caretColor: "#0f172a",
                  whiteSpace: "pre-wrap",
                  background: color.surface,
                  transition: "background 0.2s",
                }}
              className="[&_li]:ml-6 [&_ol]:list-decimal [&_ol]:space-y-2 [&_p]:mb-5 [&_strong]:font-extrabold [&_u]:decoration-[0.18em] [&_u]:decoration-current [&_u]:underline-offset-[0.18em] [&_ul]:list-disc [&_ul]:space-y-2"
            />
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12 }}>
            <span
              style={{
                fontSize: 10,
                color: "rgba(148,163,184,0.9)",
                fontWeight: 500,
              }}
            >
              {new Date().toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
              })}
            </span>
            <span
              style={{
                fontSize: 10,
                color: "rgba(148,163,184,0.9)",
                fontWeight: 500,
              }}
            >
              Cmd/Ctrl + Enter to save
            </span>
          </div>
        </div>
      </div>
      </div>

      <style>{`[data-placeholder]:empty:before{content:attr(data-placeholder);color:rgba(15,23,42,0.32);font-style:italic;pointer-events:none}`}</style>
    </div>
  );
}

function getReadableNoteBadgeLabel(subject: string) {
  const normalizedText = subject
    .replace(/[^a-z0-9\s-]/gi, " ")
    .trim()
    .replace(/\s+/g, " ");
  
  const baseText = normalizedText || "Note";
  const compactText = baseText.slice(0, 15);

  if (baseText.length > 15) {
    return `${compactText}...`.toUpperCase();
  }

  return compactText.toUpperCase();
}

function NotesGridSection({
  notes,
  onNoteOpen,
  onNoteTogglePin,
  onNoteDelete,
}: {
  notes: AcademyData["notes"];
  onNoteOpen: (noteId: string) => void;
  onNoteTogglePin: (noteId: string, pinned: boolean) => void;
  onNoteDelete: (noteId: string) => Promise<boolean>;
}) {
  return (
    <div className="space-y-6">
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {notes.map((note) => (
          <article
            key={note.id}
            role="button"
            tabIndex={0}
            onClick={() => onNoteOpen(note.id)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onNoteOpen(note.id);
              }
            }}
            className={`relative flex h-[14.5rem] w-full min-w-0 cursor-pointer flex-col rounded-[24px] border border-slate-200 p-4 text-left text-slate-950 shadow-[0_18px_45px_rgba(15,23,42,0.08)] transition hover:-translate-y-1 hover:shadow-[0_26px_55px_rgba(15,23,42,0.12)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-400 sm:h-[17.5rem] sm:rounded-[28px] sm:p-5 xl:h-[19.5rem] ${note.accentClass}`}
          >
            <div className="flex min-h-[2.5rem] items-center justify-between text-sm uppercase tracking-[0.2em]">
              <span
                className="max-w-[12rem] truncate text-[11px] font-black tracking-[0.24em] text-slate-500"
                aria-label={`Note label ${getReadableNoteBadgeLabel(note.subject)}`}
              >
                {getReadableNoteBadgeLabel(note.subject)}
              </span>
              <div className="-mr-2 flex items-center gap-1">
                <TrashBin
                  onClick={(e) => {
                    e.stopPropagation();
                    void onNoteDelete(note.id).catch(() => undefined);
                  }}
                />
                <PushPin
                  active={note.pinned}
                  onClick={(e) => {
                    e.stopPropagation();
                    void onNoteTogglePin(note.id, !note.pinned);
                  }}
                />
              </div>
            </div>
            <div className="mt-4 min-w-0 flex-1 overflow-hidden sm:mt-6">
              <p className="line-clamp-4 break-words text-sm leading-6 text-slate-700 sm:line-clamp-6 xl:line-clamp-7">
                {note.summary}
              </p>
            </div>
            <p className="mt-auto pt-3 text-xs font-bold uppercase tracking-[0.24em] text-slate-400 sm:pt-6">
              {new Date(note.date).toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
              })}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}

function NotesPanel({
  notes,
  totalNotesCount,
  onNoteOpen,
  onNoteTogglePin,
  onNoteDelete,
  statusMessage,
  setupMessage,
  searchQuery,
  onSearchChange,
  onSearchCancel,
}: {
  notes: AcademyData["notes"];
  totalNotesCount: number;
  onNoteOpen: (noteId: string) => void;
  onNoteTogglePin: (noteId: string, pinned: boolean) => void;
  onNoteDelete: (noteId: string) => Promise<boolean>;
  statusMessage: string | null;
  setupMessage: string | null;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchCancel: () => void;
}) {
  const normalizedSearchQuery = searchQuery.trim();
  const hasActiveSearch = normalizedSearchQuery.length > 0;

  return (
    <section className="space-y-10 sm:space-y-12">
      <div className="flex flex-col gap-4 pb-2 sm:pb-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <h1 className="text-5xl font-black tracking-tight text-slate-950">NOTES</h1>
        </div>

        <div className="flex w-full min-w-0 lg:w-auto lg:min-w-[37rem]">
          <label className="relative block min-w-0 flex-1 sm:max-w-[32rem] lg:w-[32rem] lg:flex-none">
            <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-slate-400 sm:left-5">
              <SearchIcon />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search note"
              className="h-12 w-full rounded-full border border-[#87b8ff] bg-white pl-11 pr-12 text-sm font-medium text-slate-700 shadow-[0_10px_28px_rgba(15,23,42,0.08)] outline-none transition placeholder:text-slate-400 focus:border-[#5fa0ff] focus:ring-4 focus:ring-[#dbeafe] sm:h-14 sm:pl-14 sm:text-[1.05rem]"
            />
            {hasActiveSearch ? (
              <button
                type="button"
                onClick={onSearchCancel}
                className="absolute inset-y-0 right-4 flex items-center text-slate-400 transition hover:text-slate-700"
                aria-label="Clear note search"
              >
                <SearchClearIcon />
              </button>
            ) : null}
          </label>
        </div>
      </div>

      {setupMessage ? (
        <p className="rounded-[24px] border border-amber-200 bg-amber-50 px-5 py-4 text-sm font-medium text-amber-900">
          {setupMessage}
        </p>
      ) : null}

      {statusMessage ? (
        <p className="rounded-[24px] border border-sky-200 bg-sky-50 px-5 py-4 text-sm font-medium text-sky-900">
          {statusMessage}
        </p>
      ) : null}

      {!notes.length ? (
        <div className="rounded-[32px] border border-dashed border-slate-300 bg-white/80 px-8 py-16 text-center shadow-sm">
          {hasActiveSearch && totalNotesCount > 0 ? (
            <>
              <h2 className="text-2xl font-black text-slate-900">No matching notes</h2>
              <p className="mt-3 text-base text-slate-600">
                No notes match &quot;{normalizedSearchQuery}&quot;. Tap the X inside search to see all notes again.
              </p>
            </>
          ) : (
            <>
              <h2 className="text-2xl font-black text-slate-900">No notes yet</h2>
              <p className="mt-3 text-base text-slate-600">
                Add a note to start building your pinned and unpinned note board.
              </p>
            </>
          )}
        </div>
      ) : (
        <NotesGridSection
          notes={notes}
          onNoteOpen={onNoteOpen}
          onNoteTogglePin={onNoteTogglePin}
          onNoteDelete={onNoteDelete}
        />
      )}
    </section>
  );
}

function NoteToolbarLetterIcon({
  label,
  italic = false,
  underlined = false,
  className = "",
}: {
  label: string;
  italic?: boolean;
  underlined?: boolean;
  className?: string;
}) {
  return (
    <span
      className={`inline-block font-black leading-none text-current ${
        className || "text-[1.5rem]"
      } ${italic ? "italic -skew-x-12" : ""} ${
        underlined ? "underline decoration-[2.5px] underline-offset-[0.26em]" : ""
      }`}
    >
      {label}
    </span>
  );
}

function NoteToolbarBulletListIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="h-[1.15rem] w-[1.15rem] text-current"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="4.25" cy="4.75" r="1.35" fill="currentColor" />
      <circle cx="4.25" cy="10" r="1.35" fill="currentColor" />
      <circle cx="4.25" cy="15.25" r="1.35" fill="currentColor" />
      <path d="M8 4.75h8.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M8 10h8.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M8 15.25h8.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  );
}

function NoteToolbarNumberedListIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="h-[1.15rem] w-[1.15rem] text-current"
      fill="none"
      aria-hidden="true"
    >
      <path d="M8.25 4.75h8" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M8.25 10h8" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M8.25 15.25h8" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      <path
        d="M3.3 3.8h1.5v3.1"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M2.9 10.1c.15-.95.8-1.45 1.65-1.45.95 0 1.6.55 1.6 1.35 0 .55-.25.95-.85 1.5l-1.8 1.6h2.7"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3.05 13.95h2.35c.8 0 1.35.45 1.35 1.15 0 .85-.65 1.45-1.7 1.45-.85 0-1.55-.3-1.95-.9"
        stroke="currentColor"
        strokeWidth="1.55"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function RevisionNextIcon() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 20 20"
      className="h-5 w-5"
      fill="none"
    >
      <path
        d="M7 4.5 12.5 10 7 15.5"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PlaylistStackIcon() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 18 18"
      className="h-4 w-4"
      fill="none"
    >
      <path
        d="M4 5.25h10"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M4 9h7.5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M4 12.75h9"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M12.8 7.3 15 8.6l-2.2 1.3"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MoreVerticalIcon() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 20 20"
      className="h-5 w-5"
      fill="currentColor"
    >
      <circle cx="10" cy="4.25" r="1.5" />
      <circle cx="10" cy="10" r="1.5" />
      <circle cx="10" cy="15.75" r="1.5" />
    </svg>
  );
}

function PlaylistEditIcon() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 20 20"
      className="h-5 w-5"
      fill="none"
    >
      <path
        d="M4.75 14.5 4 16l1.5-.75L14.7 6.05a1.4 1.4 0 1 0-1.98-1.98L4.75 12.04Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M11.75 5.05 14.95 8.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function PlaylistDeleteIcon() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 20 20"
      className="h-5 w-5"
      fill="none"
    >
      <path
        d="M6.75 6.5v7"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M10 6.5v7"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M13.25 6.5v7"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M4.75 5.25h10.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M7.75 3.75h4.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M5.75 5.25v9.5c0 .83.67 1.5 1.5 1.5h5.5c.83 0 1.5-.67 1.5-1.5v-9.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function getRevisionThumbnailTheme(revisionId: string, pinned: boolean) {
  if (pinned) {
    return {
      shellClass: "from-blue-950 via-indigo-900 to-sky-700 text-white",
      badgeClass: "bg-white/14 text-white ring-1 ring-white/20",
      accentClass: "bg-cyan-300/25",
      tileClass: "bg-white/14 text-white",
    };
  }

  const themes = [
    {
      shellClass: "from-orange-900 via-amber-800 to-yellow-700 text-white",
      badgeClass: "bg-white/14 text-white ring-1 ring-white/20",
      accentClass: "bg-orange-200/20",
      tileClass: "bg-white/16 text-white",
    },
    {
      shellClass: "from-emerald-950 via-emerald-800 to-lime-700 text-white",
      badgeClass: "bg-white/14 text-white ring-1 ring-white/20",
      accentClass: "bg-lime-200/20",
      tileClass: "bg-white/16 text-white",
    },
    {
      shellClass: "from-fuchsia-950 via-rose-900 to-orange-600 text-white",
      badgeClass: "bg-white/14 text-white ring-1 ring-white/20",
      accentClass: "bg-rose-200/20",
      tileClass: "bg-white/16 text-white",
    },
  ];

  const hash = revisionId.split("").reduce((total, char) => total + char.charCodeAt(0), 0);
  return themes[hash % themes.length];
}

function RevisionActionSheet({
  title,
  editTitle,
  editDescription,
  deleteTitle,
  deleteDescription,
  onClose,
  onEdit,
  onDelete,
}: {
  title: string;
  editTitle: string;
  editDescription: string;
  deleteTitle: string;
  deleteDescription: string;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-slate-950/35 p-4 backdrop-blur-sm sm:items-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[22rem] rounded-[28px] bg-white px-4 pb-4 pt-3 shadow-2xl ring-1 ring-slate-200"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-slate-200 sm:hidden" />
        <p className="px-3 pb-2 text-sm font-semibold text-slate-400">
          {title}
        </p>

        <button
          type="button"
          onClick={onEdit}
          className="flex w-full items-start gap-3 rounded-[20px] px-3 py-3 text-left transition hover:bg-slate-50"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-500">
            <PlaylistEditIcon />
          </span>
          <span className="min-w-0">
            <span className="block text-base font-bold text-slate-900">{editTitle}</span>
            <span className="block text-sm text-slate-500">{editDescription}</span>
          </span>
        </button>

        <div className="mx-3 border-t border-slate-200" />

        <button
          type="button"
          onClick={onDelete}
          className="flex w-full items-start gap-3 rounded-[20px] px-3 py-3 text-left text-rose-600 transition hover:bg-rose-50"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
            <PlaylistDeleteIcon />
          </span>
          <span className="min-w-0">
            <span className="block text-base font-bold">{deleteTitle}</span>
            <span className="block text-sm text-rose-400">{deleteDescription}</span>
          </span>
        </button>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full border-t border-slate-300 pt-4 text-center text-sm font-semibold text-slate-700 transition hover:text-slate-950"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}

function EditTitleDialog({
  dialogTitle,
  description,
  inputLabel,
  placeholder,
  title,
  initialPinned,
  pinLabel,
  pinDescription,
  onClose,
  onSave,
}: {
  dialogTitle: string;
  description: string;
  inputLabel: string;
  placeholder: string;
  title: string;
  initialPinned?: boolean;
  pinLabel?: string;
  pinDescription?: string;
  onClose: () => void;
  onSave: (input: { title: string; pinned?: boolean }) => void;
}) {
  const [draftTitle, setDraftTitle] = useState(title);
  const [draftPinned, setDraftPinned] = useState(initialPinned ?? false);
  const normalizedTitle = draftTitle.trim();
  const showPinToggle = initialPinned !== undefined;

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/35 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-[28px] bg-white p-6 shadow-2xl ring-1 ring-slate-200"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-950"
          aria-label="Close dialog"
        >
          <PlaylistCloseIcon />
        </button>

        <h2 className="text-2xl font-black tracking-tight text-slate-950">{dialogTitle}</h2>
        <p className="mt-2 text-sm text-slate-500">
          {description}
        </p>

        <label className="mt-5 block space-y-2">
          <span className="text-sm font-semibold text-slate-700">{inputLabel}</span>
          <input
            autoFocus
            type="text"
            value={draftTitle}
            onChange={(event) => setDraftTitle(event.target.value)}
            maxLength={TITLE_CHARACTER_LIMIT}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-base text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            placeholder={placeholder}
          />
          <p className="text-xs font-medium text-slate-400">
            Max {TITLE_CHARACTER_LIMIT} characters
          </p>
        </label>

        {showPinToggle ? (
          <button
            type="button"
            onClick={() => setDraftPinned((current) => !current)}
            aria-pressed={draftPinned}
            className={`mt-5 flex w-full items-center justify-between rounded-[24px] border px-4 py-4 text-left transition ${
              draftPinned
                ? "border-blue-200 bg-blue-50"
                : "border-slate-200 bg-slate-50/70 hover:bg-slate-50"
            }`}
          >
            <span className="min-w-0">
              <span className="block text-sm font-bold text-slate-900">
                {pinLabel ?? "Pin this playlist"}
              </span>
              <span className="mt-1 block text-sm text-slate-500">
                {pinDescription ?? "Keep this playlist near the top of your revision board."}
              </span>
            </span>
            <span
              className={`relative ml-4 flex h-7 w-12 shrink-0 rounded-full transition ${
                draftPinned ? "bg-blue-600" : "bg-slate-300"
              }`}
            >
              <span
                className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition ${
                  draftPinned ? "left-6" : "left-1"
                }`}
              />
            </span>
          </button>
        ) : null}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() =>
              onSave({
                title: normalizedTitle,
                pinned: showPinToggle ? draftPinned : undefined,
              })
            }
            disabled={!normalizedTitle}
            className="rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

function AddRevisionPlaylistDialog({
  isOpen,
  onClose,
  onCreate,
}: {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (input: { title: string; pinned: boolean }) => boolean;
}) {
  const [draftTitle, setDraftTitle] = useState("");
  const [pinned, setPinned] = useState(false);
  const normalizedTitle = draftTitle.trim();

  function handleClose() {
    setDraftTitle("");
    setPinned(false);
    onClose();
  }

  const closeDialogFromEscape = useEffectEvent(() => {
    setDraftTitle("");
    setPinned(false);
    onClose();
  });

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeDialogFromEscape();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center bg-slate-950/35 p-4 backdrop-blur-sm"
      onClick={handleClose}
    >
      <div
        className="relative w-full max-w-lg rounded-[32px] bg-white p-6 shadow-[0_35px_100px_rgba(15,23,42,0.24)] ring-1 ring-slate-200 sm:p-7"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleClose}
          className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-950"
          aria-label="Close add playlist dialog"
        >
          <PlaylistCloseIcon />
        </button>

        <div className="space-y-2">
          <p className="text-[0.72rem] font-black uppercase tracking-[0.24em] text-blue-500">
            Revision
          </p>
          <h2 className="text-3xl font-black tracking-tight text-slate-950">
            Add Playlist
          </h2>
          <p className="text-sm leading-6 text-slate-500 sm:text-base">
            Create a new revision playlist with a clean title, then choose whether it should start pinned on your board.
          </p>
        </div>

        <label className="mt-6 block space-y-2">
          <span className="text-sm font-semibold text-slate-700">Playlist title</span>
          <input
            autoFocus
            type="text"
            value={draftTitle}
            onChange={(event) => setDraftTitle(event.target.value)}
            maxLength={TITLE_CHARACTER_LIMIT}
            placeholder="Enter playlist title"
            className="w-full rounded-[22px] border border-slate-200 px-4 py-3.5 text-base text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
          />
          <p className="text-xs font-medium text-slate-400">
            Max {TITLE_CHARACTER_LIMIT} characters
          </p>
        </label>

        <button
          type="button"
          onClick={() => setPinned((current) => !current)}
          aria-pressed={pinned}
          className={`mt-5 flex w-full items-center justify-between rounded-[24px] border px-4 py-4 text-left transition ${
            pinned
              ? "border-blue-200 bg-blue-50"
              : "border-slate-200 bg-slate-50/70 hover:bg-slate-50"
          }`}
        >
          <span className="min-w-0">
            <span className="block text-sm font-bold text-slate-900">Pin this playlist</span>
            <span className="mt-1 block text-sm text-slate-500">
              Turn this on if you want it to stay near the top of Revision.
            </span>
          </span>
          <span
            className={`relative ml-4 flex h-7 w-12 shrink-0 rounded-full transition ${
              pinned ? "bg-blue-600" : "bg-slate-300"
            }`}
          >
            <span
              className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition ${
                pinned ? "left-6" : "left-1"
              }`}
            />
          </span>
        </button>

        <div className="mt-7 flex justify-end gap-3">
          <button
            type="button"
            onClick={handleClose}
            className="rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              if (onCreate({ title: normalizedTitle, pinned })) {
                setDraftTitle("");
                setPinned(false);
              }
            }}
            disabled={!normalizedTitle}
            className="rounded-full bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            Create
          </button>
        </div>
      </div>
    </div>
  );
}

function ConfirmDeleteDialog({
  title,
  message,
  confirmLabel,
  onClose,
  onConfirm,
}: {
  title: string;
  message: string;
  confirmLabel: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/35 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-[28px] bg-white p-6 shadow-2xl ring-1 ring-slate-200"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 className="text-2xl font-black tracking-tight text-slate-950">{title}</h2>
        <p className="mt-3 text-base leading-7 text-slate-600">{message}</p>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-full bg-rose-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-rose-700"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

function CompactVideoActionMenu({
  onClose,
  onEdit,
  onDelete,
}: {
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handlePointerDown(event: globalThis.MouseEvent | TouchEvent) {
      const target = event.target as Node | null;

      if (target && menuRef.current?.contains(target)) {
        return;
      }

      onClose();
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  return (
    <div
      ref={menuRef}
      className="absolute right-0 top-11 z-20 w-52 rounded-[24px] border border-slate-200/80 bg-white py-2 shadow-[0_22px_50px_rgba(15,23,42,0.18)] ring-1 ring-slate-100"
      onClick={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        onClick={onEdit}
        className="flex w-full items-center gap-3 px-4 py-3 text-left text-[1rem] font-medium text-slate-900 transition hover:bg-slate-50"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-500">
          <PlaylistEditIcon />
        </span>
        <span>Edit title</span>
      </button>

      <button
        type="button"
        onClick={onDelete}
        className="flex w-full items-center gap-3 px-4 py-3 text-left text-[1rem] font-medium text-rose-600 transition hover:bg-rose-50"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-500">
          <PlaylistDeleteIcon />
        </span>
        <span>Delete video</span>
      </button>
    </div>
  );
}

function SearchIcon() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 20 20"
      className="h-5 w-5"
      fill="none"
    >
      <circle
        cx="8.5"
        cy="8.5"
        r="4.75"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M12.2 12.2 16 16"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SearchClearIcon() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 20 20"
      className="h-4 w-4"
      fill="none"
    >
      <path
        d="M5.5 5.5 14.5 14.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M14.5 5.5 5.5 14.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function NoteToolbarAlignLeftIcon() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 20 20"
      className="h-[1.12rem] w-[1.12rem]"
      fill="none"
    >
      <path d="M2.8 4.75h14.4" stroke="currentColor" strokeWidth="2.05" strokeLinecap="round" />
      <path d="M2.8 9.2h10.2" stroke="currentColor" strokeWidth="2.05" strokeLinecap="round" />
      <path d="M2.8 13.65h14.4" stroke="currentColor" strokeWidth="2.05" strokeLinecap="round" />
      <path d="M2.8 18.1h10.2" stroke="currentColor" strokeWidth="2.05" strokeLinecap="round" />
    </svg>
  );
}

function NoteToolbarAlignCenterIcon() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 20 20"
      className="h-[1.12rem] w-[1.12rem]"
      fill="none"
    >
      <path d="M2.8 4.75h14.4" stroke="currentColor" strokeWidth="2.05" strokeLinecap="round" />
      <path d="M4.9 9.2h10.2" stroke="currentColor" strokeWidth="2.05" strokeLinecap="round" />
      <path d="M2.8 13.65h14.4" stroke="currentColor" strokeWidth="2.05" strokeLinecap="round" />
      <path d="M4.9 18.1h10.2" stroke="currentColor" strokeWidth="2.05" strokeLinecap="round" />
    </svg>
  );
}

function NoteToolbarAlignRightIcon() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 20 20"
      className="h-[1.12rem] w-[1.12rem]"
      fill="none"
    >
      <path d="M2.8 4.75h14.4" stroke="currentColor" strokeWidth="2.05" strokeLinecap="round" />
      <path d="M7 9.2h10.2" stroke="currentColor" strokeWidth="2.05" strokeLinecap="round" />
      <path d="M2.8 13.65h14.4" stroke="currentColor" strokeWidth="2.05" strokeLinecap="round" />
      <path d="M7 18.1h10.2" stroke="currentColor" strokeWidth="2.05" strokeLinecap="round" />
    </svg>
  );
}

type NoteToolbarCommand =
  | "bold"
  | "italic"
  | "underline"
  | "insertUnorderedList"
  | "insertOrderedList"
  | "justifyLeft"
  | "justifyCenter"
  | "justifyRight";

type NoteToolbarAlignment = "left" | "center" | "right";
type NoteToolbarListKind = "unordered" | "ordered" | null;

type NoteEditorTool = {
  command: NoteToolbarCommand;
  icon: ReactNode;
  title: string;
};

type EditorInkColorOption = {
  label: string;
  value: string;
};

const editorInkColorOptions: EditorInkColorOption[] = [
  { label: "Orange", value: "#f59e0b" },
  { label: "Yellow", value: "#eab308" },
  { label: "Green", value: "#22c55e" },
  { label: "Teal", value: "#14b8a6" },
  { label: "Sky", value: "#0ea5e9" },
  { label: "Blue", value: "#3b82f6" },
  { label: "Violet", value: "#8b5cf6" },
  { label: "Pink", value: "#ec4899" },
  { label: "Red", value: "#ef4444" },
  { label: "Slate", value: "#334155" },
];

const noteFormattingTools: NoteEditorTool[] = [
  {
    command: "bold",
    icon: <NoteToolbarLetterIcon label="B" />,
    title: "Bold",
  },
  {
    command: "italic",
    icon: <NoteToolbarLetterIcon label="I" italic />,
    title: "Italic",
  },
  {
    command: "underline",
    icon: <NoteToolbarLetterIcon label="U" underlined />,
    title: "Underline",
  },
];

const noteListTools: NoteEditorTool[] = [
  {
    command: "insertUnorderedList",
    icon: <NoteToolbarBulletListIcon />,
    title: "Bullet List",
  },
  {
    command: "insertOrderedList",
    icon: <NoteToolbarNumberedListIcon />,
    title: "Numbered List",
  },
];

const noteAlignmentTools: NoteEditorTool[] = [
  {
    command: "justifyLeft",
    icon: <NoteToolbarAlignLeftIcon />,
    title: "Align Left",
  },
  {
    command: "justifyCenter",
    icon: <NoteToolbarAlignCenterIcon />,
    title: "Align Center",
  },
  {
    command: "justifyRight",
    icon: <NoteToolbarAlignRightIcon />,
    title: "Align Right",
  },
];

type ActiveNoteToolState = Record<NoteToolbarCommand | "marker", boolean>;

const defaultActiveNoteToolState: ActiveNoteToolState = {
  bold: false,
  italic: false,
  underline: false,
  insertUnorderedList: false,
  insertOrderedList: false,
  justifyLeft: false,
  justifyCenter: false,
  justifyRight: false,
  marker: false,
};

const AUTO_SAVE_DELAY_MS = 300;

function areActiveNoteToolStatesEqual(
  left: ActiveNoteToolState,
  right: ActiveNoteToolState,
) {
  return (
    left.bold === right.bold &&
    left.italic === right.italic &&
    left.underline === right.underline &&
    left.insertUnorderedList === right.insertUnorderedList &&
    left.insertOrderedList === right.insertOrderedList &&
    left.justifyLeft === right.justifyLeft &&
    left.justifyCenter === right.justifyCenter &&
    left.justifyRight === right.justifyRight &&
    left.marker === right.marker
  );
}

function normalizeColorValue(colorValue: string) {
  const normalizedValue = colorValue.trim().toLowerCase();

  if (!normalizedValue) {
    return null;
  }

  if (/^#[0-9a-f]{6}$/i.test(normalizedValue)) {
    return normalizedValue;
  }

  if (/^#[0-9a-f]{3}$/i.test(normalizedValue)) {
    return `#${normalizedValue
      .slice(1)
      .split("")
      .map((character) => `${character}${character}`)
      .join("")}`;
  }

  const rgbMatch = normalizedValue.match(
    /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,[\d.]+\s*)?\)$/,
  );

  if (!rgbMatch) {
    return null;
  }

  const [, red, green, blue] = rgbMatch;
  return `#${[red, green, blue]
    .map((channelValue) => Number(channelValue).toString(16).padStart(2, "0"))
    .join("")}`;
}

function resolveEditorInkColor(colorValue: string | null) {
  if (!colorValue) {
    return null;
  }

  const normalizedColorValue = normalizeColorValue(colorValue);

  if (!normalizedColorValue) {
    return null;
  }

  return (
    editorInkColorOptions.find((option) => option.value === normalizedColorValue)?.value ?? null
  );
}

function sanitizeNoteEditorHtml(html: string) {
  let cleaned = html
    .replace(/&amp;nbsp;|&nbsp;/gi, " ")
    .replace(/<mark\b[^>]*>([\s\S]*?)<\/mark>/gi, "$1")
    .replace(/\sstyle="([^"]*)"/gi, (_, rawStyles: string) => {
      const sanitizedStyles = rawStyles
        .split(";")
        .map((style) => style.trim())
        .filter(Boolean)
        .filter((style) => {
          const property = style.split(":")[0]?.trim().toLowerCase();
          return property !== "background" && property !== "background-color";
        })
        .join("; ");

      return sanitizedStyles ? ` style="${sanitizedStyles}"` : "";
    });

  if (typeof document !== "undefined") {
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = cleaned;

    const divs = tempDiv.querySelectorAll("div");
    divs.forEach((div) => {
      const p = document.createElement("p");
      p.innerHTML = div.innerHTML;
      Array.from(div.attributes).forEach((attr) => p.setAttribute(attr.name, attr.value));
      div.replaceWith(p);
    });

    const fragment = document.createDocumentFragment();
    let currentP: HTMLParagraphElement | null = null;

    Array.from(tempDiv.childNodes).forEach((node) => {
      if (
        node.nodeType === Node.TEXT_NODE ||
        (node.nodeType === Node.ELEMENT_NODE &&
          !["P", "UL", "OL", "H1", "H2", "H3", "H4", "H5", "H6", "BLOCKQUOTE"].includes(
            node.nodeName,
          ))
      ) {
        if (!currentP) {
          currentP = document.createElement("p");
          fragment.appendChild(currentP);
        }
        currentP.appendChild(node.cloneNode(true));
      } else {
        fragment.appendChild(node.cloneNode(true));
        currentP = null;
      }
    });

    tempDiv.innerHTML = "";
    tempDiv.appendChild(fragment);

    tempDiv.querySelectorAll("p").forEach((p) => {
      if (!p.innerHTML.trim() && p.innerHTML !== "<br>") {
        if (!p.querySelector("br")) {
          p.remove();
        }
      }
    });

    cleaned = tempDiv.innerHTML;
  }

  return cleaned;
}

function normalizeLegacyNoteEditorHtml(html: string) {
  return sanitizeNoteEditorHtml(html)
    .replace(/<\/?u\b[^>]*>/gi, "")
    .replace(
      /<span([^>]*)style="([^"]*)"([^>]*)>/gi,
      (fullMatch, beforeAttrs: string, rawStyles: string, afterAttrs: string) => {
        const combinedAttrs = `${beforeAttrs} ${afterAttrs}`;

        if (/data-note-decoration=/i.test(combinedAttrs)) {
          return fullMatch;
        }

        const cleanedStyles = rawStyles
          .split(";")
          .map((style) => style.trim())
          .filter(Boolean)
          .filter((style) => {
            const property = style.split(":")[0]?.trim().toLowerCase();
            return !property.startsWith("text-decoration") && property !== "text-underline-offset";
          })
          .join("; ");

        return `<span${beforeAttrs}${cleanedStyles ? ` style="${cleanedStyles}"` : ""}${afterAttrs}>`;
      },
    );
}

function getEditorSelectionRange(
  container: HTMLDivElement,
  requireExpandedSelection = true,
) {
  const selection = window.getSelection();

  if (!selection || selection.rangeCount === 0) {
    return null;
  }

  const range = selection.getRangeAt(0);

  if (!container.contains(range.commonAncestorContainer)) {
    return null;
  }

  if (requireExpandedSelection && selection.isCollapsed) {
    return null;
  }

  return range;
}

function queryCommandStateWithinEditor(
  container: HTMLDivElement,
  command: NoteToolbarCommand,
) {
  if (!getEditorSelectionRange(container, false)) {
    return false;
  }

  const formattingContext = getSelectionFormattingContext(container);

  if (!formattingContext) {
    return false;
  }

  switch (command) {
    case "underline":
      return formattingContext.underline || queryDocumentCommandState(command);
    case "insertUnorderedList":
      return formattingContext.list === "unordered" || queryDocumentCommandState(command);
    case "insertOrderedList":
      return formattingContext.list === "ordered" || queryDocumentCommandState(command);
    case "justifyLeft":
      return formattingContext.align === "left";
    case "justifyCenter":
      return formattingContext.align === "center";
    case "justifyRight":
      return formattingContext.align === "right";
    default:
      return queryDocumentCommandState(command);
  }
}

function queryCommandValueWithinEditor(
  container: HTMLDivElement,
  command: "foreColor",
) {
  if (!getEditorSelectionRange(container, false)) {
    return null;
  }

  try {
    const commandValue = document.queryCommandValue(command);
    return typeof commandValue === "string" ? commandValue : null;
  } catch {
    return null;
  }
}

function queryDocumentCommandState(command: NoteToolbarCommand | "foreColor") {
  try {
    return document.queryCommandState(command);
  } catch {
    return false;
  }
}

function resolveToolbarAlignmentValue(
  value: string | null | undefined,
): NoteToolbarAlignment | null {
  const normalizedValue = value?.trim().toLowerCase();

  if (normalizedValue === "center") {
    return "center";
  }

  if (normalizedValue === "right") {
    return "right";
  }

  if (normalizedValue === "left") {
    return "left";
  }

  return null;
}

function getSelectionFormattingContext(container: HTMLDivElement) {
  const selectionRange = getEditorSelectionRange(container, false);

  if (!selectionRange) {
    return null;
  }

  const selection = window.getSelection();
  const nodesToInspect = [
    selectionRange.startContainer,
    selectionRange.endContainer,
    selection?.anchorNode ?? null,
    selection?.focusNode ?? null,
  ];
  let underline = false;
  let marker = false;
  let color: string | null = null;
  let list: NoteToolbarListKind = null;
  let align: NoteToolbarAlignment | null = null;

  for (const node of nodesToInspect) {
    let currentNode: Node | null = node;

    while (currentNode && currentNode !== container) {
      if (currentNode instanceof HTMLElement) {
        if (!color && currentNode.style.color) {
          color = currentNode.style.color;
        }

        if (currentNode.dataset.noteDecoration === "underline") {
          underline = true;
        }

        if (currentNode.dataset.noteDecoration === "marker") {
          marker = true;
        }

        if (!list) {
          if (currentNode.tagName === "UL") {
            list = "unordered";
          } else if (currentNode.tagName === "OL") {
            list = "ordered";
          }
        }

        if (!align) {
          align =
            resolveToolbarAlignmentValue(currentNode.style.textAlign) ??
            resolveToolbarAlignmentValue(window.getComputedStyle(currentNode).textAlign);
        }
      }

      currentNode = currentNode.parentNode;
    }
  }

  return { color, marker, underline, list, align: align ?? "left" };
}

function applyInlineStyles(
  element: HTMLElement,
  styles: InlineStyleMap,
) {
  Object.entries(styles).forEach(([property, value]) => {
    if (value) {
      const cssPropertyName = property.replace(/[A-Z]/g, (character) => `-${character.toLowerCase()}`);
      element.style.setProperty(cssPropertyName, value);
    }
  });
}

function getMarkerDecorationStyles(color: string): InlineStyleMap {
  return {
    color,
  };
}

function isWithinDecoration(node: Node, decorationKind: "underline" | "marker") {
  let currentNode: Node | null = node.parentNode;

  while (currentNode) {
    if (
      currentNode instanceof HTMLElement &&
      currentNode.dataset.noteDecoration === decorationKind
    ) {
      return true;
    }

    currentNode = currentNode.parentNode;
  }

  return false;
}

function findClosestDecorationElement(
  node: Node | null,
  container: HTMLDivElement,
  decorationKind: "underline" | "marker",
) {
  let currentNode: Node | null = node;

  while (currentNode && currentNode !== container) {
    if (
      currentNode instanceof HTMLElement &&
      currentNode.dataset.noteDecoration === decorationKind
    ) {
      return currentNode;
    }

    currentNode = currentNode.parentNode;
  }

  return null;
}

function createDecorationSegment(
  decorationKind: "underline" | "marker",
  text: string,
  color: string,
) {
  const decorationSegment = document.createElement("span");
  decorationSegment.dataset.noteDecoration = decorationKind;
  decorationSegment.textContent = text;

  if (decorationKind === "underline") {
    decorationSegment.style.color = color;
    decorationSegment.style.textDecoration = "underline";
    decorationSegment.style.textDecorationColor = color;
    decorationSegment.style.textDecorationThickness = "0.08em";
    decorationSegment.style.textUnderlineOffset = "0.14em";
    return decorationSegment;
  }

  applyInlineStyles(decorationSegment, getMarkerDecorationStyles(color));
  return decorationSegment;
}

function applyDecorationSegmentsToFragment(
  fragment: DocumentFragment,
  decorationKind: "underline" | "marker",
  color: string,
) {
  const walker = document.createTreeWalker(fragment, NodeFilter.SHOW_TEXT);
  const textNodes: Text[] = [];
  let currentNode = walker.nextNode();
  let hasDecorationSegments = false;

  while (currentNode) {
    textNodes.push(currentNode as Text);
    currentNode = walker.nextNode();
  }

  for (const textNode of textNodes) {
    if (isWithinDecoration(textNode, decorationKind)) {
      continue;
    }

    const textContent = textNode.textContent ?? "";

    if (!textContent.trim()) {
      continue;
    }

    const textParts = textContent.match(/(\s+|[^\s]+)/g);

    if (!textParts?.length) {
      continue;
    }

    const replacementFragment = document.createDocumentFragment();

    for (const textPart of textParts) {
      if (!textPart.trim()) {
        replacementFragment.appendChild(document.createTextNode(textPart));
        continue;
      }

      replacementFragment.appendChild(createDecorationSegment(decorationKind, textPart, color));
      hasDecorationSegments = true;
    }

    textNode.replaceWith(replacementFragment);
  }

  return hasDecorationSegments;
}

function applyDecorationToSelection(
  container: HTMLDivElement,
  decorationKind: "underline" | "marker",
  color: string,
) {
  const selection = window.getSelection();
  const range = getEditorSelectionRange(container);

  if (!selection || !range) {
    return false;
  }

  const selectedContent = range.extractContents();
  const hasDecorationSegments = applyDecorationSegmentsToFragment(
    selectedContent,
    decorationKind,
    color,
  );
  const insertedNodes = Array.from(selectedContent.childNodes);

  if (!insertedNodes.length) {
    return false;
  }

  range.insertNode(selectedContent);

  const updatedRange = document.createRange();
  updatedRange.setStartBefore(insertedNodes[0]);
  updatedRange.setEndAfter(insertedNodes[insertedNodes.length - 1]);
  selection.removeAllRanges();
  selection.addRange(updatedRange);

  return hasDecorationSegments;
}

function applyUnderlineDecoration(container: HTMLDivElement, color: string) {
  return applyDecorationToSelection(container, "underline", color);
}

function applyMarkerDecoration(container: HTMLDivElement, color: string) {
  if (!getEditorSelectionRange(container, false)) {
    return false;
  }

  document.execCommand("styleWithCSS", false, "true");
  document.execCommand("foreColor", false, color);
  return true;
}

function insertMarkerTextAtSelection(container: HTMLDivElement, text: string, color: string) {
  const selection = window.getSelection();
  const range = getEditorSelectionRange(container, false);

  if (!selection || !range) {
    return false;
  }

  const existingMarkerElement = range.collapsed
    ? findClosestDecorationElement(range.startContainer, container, "marker")
    : null;
  const normalizedRequestedColor = normalizeColorValue(color);
  const normalizedExistingMarkerColor =
    existingMarkerElement instanceof HTMLElement
      ? normalizeColorValue(existingMarkerElement.style.color)
      : null;

  range.deleteContents();

  const textNode = document.createTextNode(text);

  if (
    existingMarkerElement &&
    container.contains(existingMarkerElement) &&
    normalizedExistingMarkerColor &&
    normalizedExistingMarkerColor === normalizedRequestedColor
  ) {
    range.insertNode(textNode);

    const updatedRange = document.createRange();
    updatedRange.setStart(textNode, text.length);
    updatedRange.collapse(true);
    selection.removeAllRanges();
    selection.addRange(updatedRange);
    return true;
  }

  const markerSpan = document.createElement("span");
  markerSpan.dataset.noteDecoration = "marker";
  applyInlineStyles(markerSpan, getMarkerDecorationStyles(color));
  markerSpan.appendChild(textNode);
  range.insertNode(markerSpan);

  const updatedRange = document.createRange();
  updatedRange.setStart(textNode, text.length);
  updatedRange.collapse(true);
  selection.removeAllRanges();
  selection.addRange(updatedRange);

  return true;
}

function NoteDetailModal({
  note,
  onClose,
  onSave,
}: {
  note: NoteCard;
  onClose: () => void;
  onSave: (noteId: string, updates: Partial<NoteCard>) => Promise<boolean>;
}) {
  const initialContentHtml = normalizeLegacyNoteEditorHtml(note.contentHtml);
  const editorRef = useRef<HTMLDivElement | null>(null);
  const colorPaletteRef = useRef<HTMLDivElement | null>(null);
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedSelectionRef = useRef<Range | null>(null);
  const draftHtmlRef = useRef(initialContentHtml);
  const isSavingRef = useRef(false);
  const lastSavedHtmlRef = useRef(initialContentHtml);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isColorPaletteOpen, setIsColorPaletteOpen] = useState(false);
  const [activeTools, setActiveTools] = useState<ActiveNoteToolState>(defaultActiveNoteToolState);
  const [selectedPaintTool, setSelectedPaintTool] = useState<"marker" | null>(null);
  const [selectedInkColor, setSelectedInkColor] = useState(editorInkColorOptions[0].value);
  const [activeColorKey, setActiveColorKey] = useState<NoteColorKey>(note.colorKey);
  const [isPinned, setIsPinned] = useState(note.pinned);
  const lastSavedColorKeyRef = useRef<NoteColorKey>(note.colorKey);
  const lastSavedPinnedRef = useRef(note.pinned);
  const editNoteColorOptions: Record<
    NoteColorKey,
    { accent: string; surface: string; border: string }
  > = {
    white: { accent: "#ffffff", surface: "#ffffff", border: "#e2e8f0" },
    green: { accent: "#dcfce7", surface: "#f0fdf4", border: "#bbf7d0" },
    sky: { accent: "#dbeafe", surface: "#eff6ff", border: "#bfdbfe" },
    pink: { accent: "#fce7f3", surface: "#fdf2f8", border: "#fbcfe8" },
    peach: { accent: "#ffedd5", surface: "#fff7ed", border: "#fed7aa" },
    lavender: { accent: "#ffe4e6", surface: "#fff1f2", border: "#fecdd3" },
  };
  const activeEditorColor = editNoteColorOptions[activeColorKey];
  const editNoteTextColorOptions = editorInkColorOptions;
  const isClosing = false;

  function syncSavedSelection() {
    if (!editorRef.current) {
      savedSelectionRef.current = null;
      return null;
    }

    const currentSelectionRange = getEditorSelectionRange(editorRef.current, false);

    if (!currentSelectionRange) {
      return savedSelectionRef.current;
    }

    savedSelectionRef.current = currentSelectionRange.cloneRange();
    return savedSelectionRef.current;
  }

  function restoreSavedSelection() {
    if (!editorRef.current || !savedSelectionRef.current) {
      return false;
    }

    const { endContainer, startContainer } = savedSelectionRef.current;

    if (!editorRef.current.contains(startContainer) || !editorRef.current.contains(endContainer)) {
      savedSelectionRef.current = null;
      return false;
    }

    const selection = window.getSelection();

    if (!selection) {
      return false;
    }

    const restoredRange = savedSelectionRef.current.cloneRange();
    selection.removeAllRanges();
    selection.addRange(restoredRange);
    savedSelectionRef.current = restoredRange.cloneRange();
    return true;
  }

  function focusEditorSelection() {
    if (!editorRef.current) {
      return;
    }

    editorRef.current.focus();

    if (!getEditorSelectionRange(editorRef.current, false) && !restoreSavedSelection()) {
      placeCaretAtEnd(editorRef.current);
      syncSavedSelection();
    }
  }

  function refreshToolbarState() {
    if (!editorRef.current) {
      setActiveTools(defaultActiveNoteToolState);
      return;
    }

    const formattingContext = getSelectionFormattingContext(editorRef.current);

    if (!formattingContext) {
      setActiveTools(defaultActiveNoteToolState);
      return;
    }

    const nextActiveTools: ActiveNoteToolState = {
      bold: queryCommandStateWithinEditor(editorRef.current, "bold"),
      italic: queryCommandStateWithinEditor(editorRef.current, "italic"),
      underline:
        formattingContext.underline || queryCommandStateWithinEditor(editorRef.current, "underline"),
      insertUnorderedList: queryCommandStateWithinEditor(editorRef.current, "insertUnorderedList"),
      insertOrderedList: queryCommandStateWithinEditor(editorRef.current, "insertOrderedList"),
      justifyLeft: queryCommandStateWithinEditor(editorRef.current, "justifyLeft"),
      justifyCenter: queryCommandStateWithinEditor(editorRef.current, "justifyCenter"),
      justifyRight: queryCommandStateWithinEditor(editorRef.current, "justifyRight"),
      marker: formattingContext.marker,
    };
    const resolvedInkColor =
      resolveEditorInkColor(formattingContext.color) ??
      resolveEditorInkColor(queryCommandValueWithinEditor(editorRef.current, "foreColor"));

    setActiveTools((currentState) =>
      areActiveNoteToolStatesEqual(currentState, nextActiveTools) ? currentState : nextActiveTools,
    );

    if (resolvedInkColor && resolvedInkColor !== selectedInkColor) {
      setSelectedInkColor(resolvedInkColor);
    }
  }

  function syncEditorSelectionState() {
    syncSavedSelection();
    refreshToolbarState();
  }

  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.innerHTML = draftHtmlRef.current || "<p><br></p>";
      editorRef.current.focus();
      document.execCommand("styleWithCSS", false, "true");
      document.execCommand("defaultParagraphSeparator", false, "p");
      placeCaretAtEnd(editorRef.current);

      const initialSelectionRange = getEditorSelectionRange(editorRef.current, false);
      const initialFormattingContext = getSelectionFormattingContext(editorRef.current);
      const initialInkColor =
        resolveEditorInkColor(initialFormattingContext?.color ?? null) ??
        resolveEditorInkColor(queryCommandValueWithinEditor(editorRef.current, "foreColor"));

      savedSelectionRef.current = initialSelectionRange?.cloneRange() ?? null;
      setActiveTools(
        initialFormattingContext
          ? {
            bold: queryCommandStateWithinEditor(editorRef.current, "bold"),
            italic: queryCommandStateWithinEditor(editorRef.current, "italic"),
            underline:
              initialFormattingContext.underline ||
              queryCommandStateWithinEditor(editorRef.current, "underline"),
            insertUnorderedList: queryCommandStateWithinEditor(
              editorRef.current,
              "insertUnorderedList",
            ),
            insertOrderedList: queryCommandStateWithinEditor(
              editorRef.current,
              "insertOrderedList",
            ),
            justifyLeft: queryCommandStateWithinEditor(editorRef.current, "justifyLeft"),
            justifyCenter: queryCommandStateWithinEditor(editorRef.current, "justifyCenter"),
            justifyRight: queryCommandStateWithinEditor(editorRef.current, "justifyRight"),
            marker: initialFormattingContext.marker,
          }
          : defaultActiveNoteToolState,
      );

      if (initialInkColor) {
        setSelectedInkColor(initialInkColor);
      }
    }
  }, []);

  useEffect(() => {
    const previousHtmlOverflow = document.documentElement.style.overflow;
    const previousBodyOverflow = document.body.style.overflow;

    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";

    return () => {
      document.documentElement.style.overflow = previousHtmlOverflow;
      document.body.style.overflow = previousBodyOverflow;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isColorPaletteOpen) {
      return;
    }

    function handlePointerDown(event: globalThis.MouseEvent) {
      const target = event.target as Node;

      if (colorPaletteRef.current?.contains(target)) {
        return;
      }

      setIsColorPaletteOpen(false);
    }

    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [isColorPaletteOpen]);

  function clearAutoSaveTimer() {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
  }

  async function saveNoteSnapshot(
    contentHtml: string,
    colorKey: NoteColorKey,
    pinned = isPinned,
    previousContentHtml = lastSavedHtmlRef.current,
    previousColorKey = lastSavedColorKeyRef.current,
    previousPinned = lastSavedPinnedRef.current,
  ) {
    const hasColorChanged = colorKey !== previousColorKey;
    const hasPinnedChanged = pinned !== previousPinned;

    if (contentHtml === previousContentHtml && !hasColorChanged && !hasPinnedChanged) {
      return true;
    }

    isSavingRef.current = true;
    lastSavedHtmlRef.current = contentHtml;
    lastSavedColorKeyRef.current = colorKey;
    lastSavedPinnedRef.current = pinned;
    setErrorMessage(null);

    try {
      await onSave(note.id, {
        ...(contentHtml !== previousContentHtml && {
          contentHtml,
          summary: summarizeHtml(contentHtml),
        }),
        ...(hasColorChanged && { colorKey }),
        ...(hasPinnedChanged && { pinned }),
      });

      return true;
    } catch (error) {
      lastSavedHtmlRef.current = previousContentHtml;
      lastSavedColorKeyRef.current = previousColorKey;
      lastSavedPinnedRef.current = previousPinned;
      setIsPinned(previousPinned);
      setErrorMessage(getNotePersistenceErrorMessage("save", error));
      console.warn("Failed to save note:", error);
      return false;
    } finally {
      isSavingRef.current = false;
    }
  }

  function handleClose() {
    if (!editorRef.current || isClosing) {
      return;
    }

    const contentHtml = sanitizeNoteEditorHtml(editorRef.current.innerHTML);
    const previousContentHtml = lastSavedHtmlRef.current;
    const previousColorKey = lastSavedColorKeyRef.current;
    const previousPinned = lastSavedPinnedRef.current;

    draftHtmlRef.current = contentHtml;
    clearAutoSaveTimer();
    setIsColorPaletteOpen(false);
    setSelectedPaintTool(null);

    if (
      (contentHtml !== previousContentHtml ||
        activeColorKey !== previousColorKey ||
        isPinned !== previousPinned) &&
      !isSavingRef.current
    ) {
      void saveNoteSnapshot(
        contentHtml,
        activeColorKey,
        isPinned,
        previousContentHtml,
        previousColorKey,
        previousPinned,
      );
    }

    onClose();
  }

  const closeModalFromEscape = useEffectEvent(() => {
    void handleClose();
  });

  useEffect(() => {
    function handleEscapeKey(event: KeyboardEvent) {
      if (event.key !== "Escape") {
        return;
      }

      event.preventDefault();
      closeModalFromEscape();
    }

    document.addEventListener("keydown", handleEscapeKey);
    return () => {
      document.removeEventListener("keydown", handleEscapeKey);
    };
  }, []);

  function scheduleAutoSave(delay = AUTO_SAVE_DELAY_MS) {
    clearAutoSaveTimer();
    autoSaveTimerRef.current = setTimeout(() => {
      autoSaveTimerRef.current = null;
      void persistContent();
    }, delay);
  }

  async function persistContent() {
    if (!editorRef.current) {
      return true;
    }

    const contentHtml = sanitizeNoteEditorHtml(editorRef.current.innerHTML);
    draftHtmlRef.current = contentHtml;
    if (isSavingRef.current) {
      return false;
    }

    clearAutoSaveTimer();
    return saveNoteSnapshot(contentHtml, activeColorKey, isPinned);
  }

  function syncDraftFromEditor() {
    if (!editorRef.current) {
      return;
    }

    draftHtmlRef.current = sanitizeNoteEditorHtml(editorRef.current.innerHTML);
    setErrorMessage(null);

    if (
      draftHtmlRef.current === lastSavedHtmlRef.current &&
      activeColorKey === lastSavedColorKeyRef.current &&
      isPinned === lastSavedPinnedRef.current
    ) {
      clearAutoSaveTimer();
      return;
    }

    scheduleAutoSave();
  }

  function runCommand(
    event: MouseEvent<HTMLButtonElement>,
    command: NoteToolbarCommand,
  ) {
    event.preventDefault();

    if (!editorRef.current || isClosing) {
      return;
    }

    focusEditorSelection();
    setIsColorPaletteOpen(false);
    setSelectedPaintTool(null);

    const selectionRange = getEditorSelectionRange(editorRef.current, false);

    if (!selectionRange) {
      refreshToolbarState();
      return;
    }

    if (command === "underline") {
      if (selectionRange.collapsed) {
        document.execCommand("styleWithCSS", false, "true");
        document.execCommand("underline", false);
      } else if (applyUnderlineDecoration(editorRef.current, selectedInkColor)) {
        syncDraftFromEditor();
        syncEditorSelectionState();
        return;
      }

      syncEditorSelectionState();
      return;
    }

    document.execCommand("styleWithCSS", false, "true");
    document.execCommand(command, false);

    syncDraftFromEditor();
    syncEditorSelectionState();
  }

  function toggleColorPalette(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();

    if (isClosing) {
      return;
    }

    setIsColorPaletteOpen((currentValue) => !currentValue);
  }

  function handleColorPick(
    event: MouseEvent<HTMLButtonElement>,
    colorValue: string,
  ) {
    event.preventDefault();
    setSelectedInkColor(colorValue);
    setIsColorPaletteOpen(false);
    setSelectedPaintTool("marker");

    if (!editorRef.current || isClosing) {
      return;
    }

    focusEditorSelection();

    if (applyMarkerDecoration(editorRef.current, colorValue)) {
      syncDraftFromEditor();
    }

    syncSavedSelection();
  }

  function handleEditorBeforeInput(event: FormEvent<HTMLDivElement>) {
    if (!editorRef.current || isClosing || selectedPaintTool !== "marker") {
      return;
    }

    const nativeInputEvent = event.nativeEvent as InputEvent;

    if (
      nativeInputEvent.isComposing ||
      (nativeInputEvent.inputType !== "insertText" &&
        nativeInputEvent.inputType !== "insertCompositionText") ||
      !nativeInputEvent.data
    ) {
      return;
    }

    focusEditorSelection();

    if (!getEditorSelectionRange(editorRef.current, false)) {
      return;
    }

    event.preventDefault();

    if (insertMarkerTextAtSelection(editorRef.current, nativeInputEvent.data, selectedInkColor)) {
      syncDraftFromEditor();
      syncEditorSelectionState();
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/25 p-4 sm:p-8 backdrop-blur-md"
      onClick={() => {
        void handleClose();
      }}
    >
      <div
        className="w-full max-w-[82rem] max-h-full flex flex-col overflow-hidden rounded-[34px] border border-white/80 bg-white/92 shadow-[0_35px_120px_rgba(15,23,42,0.24)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="h-[3px] w-full bg-gradient-to-r from-slate-200 via-slate-50 to-slate-200" />

        <div className="flex items-center justify-between border-b border-slate-200/70 px-5 py-4 sm:px-7 sm:py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-[12px] border border-slate-200 bg-slate-50 text-slate-500">
              <svg
                aria-hidden
                viewBox="0 0 24 24"
                className="h-[1.05rem] w-[1.05rem]"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
            </div>
            <div>
              <h2 className="text-xl font-black tracking-tight text-slate-950 sm:text-2xl">
                {note.subject}
              </h2>
              <p className="text-[0.65rem] font-semibold uppercase tracking-[0.22em] text-slate-500">
                Review &amp; refine
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              void handleClose();
            }}
            disabled={isClosing}
            aria-label="Close edit note dialog"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-slate-200 hover:text-slate-950 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <PlaylistCloseIcon />
          </button>
        </div>

        <div
          className="flex-1 overflow-y-auto"
          onClick={() => setIsColorPaletteOpen(false)}
        >
          <div
            ref={colorPaletteRef}
            onClick={(event) => event.stopPropagation()}
            style={{
              padding: "10px 16px",
              borderBottom: "1px solid rgba(148,163,184,0.18)",
              background: "#f8fafc",
              flexShrink: 0,
            }}
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div
                className="flex items-center gap-1.5 overflow-x-auto sm:min-w-0 sm:flex-1 sm:overflow-visible"
                style={{
                  scrollbarWidth: "none",
                  WebkitOverflowScrolling: "touch",
                }}
              >
                {noteFormattingTools.map((tool) => {
                  const isActive = activeTools[tool.command];

                  return (
                    <AddNoteToolbarButton
                      key={tool.title}
                      title={tool.title}
                      active={isActive}
                      onMouseDown={(event) => runCommand(event, tool.command)}
                      disabled={isClosing}
                    >
                      {tool.icon}
                    </AddNoteToolbarButton>
                  );
                })}

                <AddNoteToolbarDivider />

                <AddNoteToolbarButton
                  title="Text color"
                  active={isColorPaletteOpen || activeTools.marker || selectedPaintTool === "marker"}
                  onMouseDown={toggleColorPalette}
                  disabled={isClosing}
                >
                  <span
                    style={{
                      display: "flex",
                      alignItems: "flex-end",
                      gap: "1px",
                      fontWeight: 900,
                      fontSize: "15px",
                      lineHeight: 1,
                    }}
                  >
                    <span>A</span>
                    <span style={{ fontSize: "12px" }}>a</span>
                  </span>
                </AddNoteToolbarButton>

                <AddNoteToolbarDivider />

                {noteListTools.map((tool) => {
                  const isActive = activeTools[tool.command];

                  return (
                    <AddNoteToolbarButton
                      key={tool.title}
                      title={tool.title}
                      active={isActive}
                      onMouseDown={(event) => runCommand(event, tool.command)}
                      disabled={isClosing}
                    >
                      {tool.icon}
                    </AddNoteToolbarButton>
                  );
                })}

                <AddNoteToolbarDivider />

                {noteAlignmentTools.map((tool) => {
                  const isActive = activeTools[tool.command];

                  return (
                    <AddNoteToolbarButton
                      key={tool.title}
                      title={tool.title}
                      active={isActive}
                      onMouseDown={(event) => runCommand(event, tool.command)}
                      disabled={isClosing}
                    >
                      {tool.icon}
                    </AddNoteToolbarButton>
                  );
                })}

                <AddNoteToolbarDivider />

                <button
                  type="button"
                  onClick={() => {
                    const nextPinned = !isPinned;
                    setIsPinned(nextPinned);

                    if (nextPinned !== lastSavedPinnedRef.current) {
                      scheduleAutoSave(250);
                    } else {
                      clearAutoSaveTimer();
                    }
                  }}
                  disabled={isClosing}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 5,
                    padding: "0 13px",
                    height: 40,
                    borderRadius: 10,
                    fontSize: 12,
                    fontWeight: 600,
                    border: isPinned
                      ? "1.5px solid rgba(96,165,250,0.34)"
                      : "1.5px solid rgba(148,163,184,0.24)",
                    background: isPinned ? "#eff6ff" : "#ffffff",
                    color: isPinned ? "#0369a1" : "#475569",
                    cursor: isClosing ? "not-allowed" : "pointer",
                    boxShadow: isPinned ? "0 6px 14px rgba(59,130,246,0.08)" : "0 1px 2px rgba(15,23,42,0.04)",
                    opacity: isClosing ? 0.45 : 1,
                  }}
                >
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                    <circle cx="12" cy="10" r="3" />
                  </svg>
                  {isPinned ? "Pinned" : "Pin"}
                </button>
              </div>

              {isColorPaletteOpen ? (
                <div
                  className="hidden shrink-0 sm:grid"
                  style={{
                    gridTemplateColumns: "repeat(5, 1fr)",
                    gap: 8,
                    marginLeft: 16,
                  }}
                >
                  {editNoteTextColorOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onMouseDown={(event) => handleColorPick(event, option.value)}
                      style={{
                        width: 18,
                        height: 18,
                        borderRadius: "999px",
                        background: option.value,
                        border:
                          option.value === selectedInkColor
                            ? "2px solid #0f172a"
                            : "1px solid rgba(148,163,184,0.28)",
                        cursor: "pointer",
                        padding: 0,
                        boxShadow:
                          option.value === selectedInkColor
                            ? "0 0 0 2px rgba(255,255,255,0.95)"
                            : "none",
                      }}
                      title={option.label}
                      aria-label={`Select ${option.label} note text color`}
                    />
                  ))}
                </div>
              ) : null}
            </div>

            {isColorPaletteOpen ? (
              <div
                className="mt-2 flex items-center gap-2 overflow-x-auto sm:hidden"
                style={{
                  scrollbarWidth: "none",
                  WebkitOverflowScrolling: "touch",
                }}
              >
                {editNoteTextColorOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onMouseDown={(event) => handleColorPick(event, option.value)}
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: "999px",
                      background: option.value,
                      border:
                        option.value === selectedInkColor
                          ? "2px solid #0f172a"
                          : "1px solid rgba(148,163,184,0.28)",
                      cursor: "pointer",
                      padding: 0,
                      flex: "0 0 auto",
                      boxShadow:
                        option.value === selectedInkColor
                          ? "0 0 0 2px rgba(255,255,255,0.95)"
                          : "none",
                    }}
                    title={option.label}
                    aria-label={`Select ${option.label} note text color`}
                  />
                ))}
              </div>
            ) : null}
          </div>

          <div style={{ padding: "22px 30px 28px", display: "flex", flexDirection: "column" }}>
            <div
              style={{
                borderRadius: 18,
                border: `1px solid ${activeEditorColor.border}`,
                background: activeEditorColor.surface,
                overflow: "hidden",
                transition: "background 0.2s, border 0.2s",
                display: "flex",
                flexDirection: "column",
                flex: 1,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "flex-start",
                  gap: 8,
                  padding: "16px 18px 0",
                  flexWrap: "wrap",
                }}
              >
                {noteColorOptions.map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => {
                      if (isClosing || activeColorKey === option.key) {
                        return;
                      }

                      setActiveColorKey(option.key);
                      scheduleAutoSave(250);
                    }}
                    aria-label={`Select ${option.label} note color`}
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: "50%",
                      background: editNoteColorOptions[option.key].accent,
                      border:
                        option.key === activeColorKey
                          ? "2px solid #0f172a"
                          : "1px solid rgba(148,163,184,0.28)",
                      boxShadow:
                        option.key === activeColorKey
                          ? "0 0 0 2px rgba(255,255,255,0.82)"
                          : "none",
                      cursor: "pointer",
                      transition: "all 0.2s",
                      padding: 0,
                    }}
                  />
                ))}
              </div>

              <div
                ref={editorRef}
                contentEditable
                suppressContentEditableWarning
                dir="ltr"
                style={{
                  ...noteEditorTextStyle,
                  flex: "none",
                  minHeight: 280,
                  padding: "14px 22px 60px",
                  color: "#0f172a",
                  fontSize: 15,
                  lineHeight: 1.9,
                  outline: "none",
                  caretColor: "#0f172a",
                  whiteSpace: "pre-wrap",
                  background: activeEditorColor.surface,
                }}
                onBeforeInput={handleEditorBeforeInput}
                onFocus={syncEditorSelectionState}
                onInput={() => {
                  syncDraftFromEditor();
                  syncEditorSelectionState();
                }}
                onKeyUp={syncEditorSelectionState}
                onMouseUp={syncEditorSelectionState}
                data-placeholder="Start writing your note..."
                className="[&_li]:ml-6 [&_ol]:list-decimal [&_ol]:space-y-2 [&_p]:mb-5 [&_strong]:font-extrabold [&_u]:decoration-[0.18em] [&_u]:decoration-current [&_u]:underline-offset-[0.18em] [&_ul]:list-disc [&_ul]:space-y-2"
              />
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 12,
                marginTop: 12,
              }}
            >
              <span
                style={{
                  fontSize: 10,
                  color: "rgba(148,163,184,0.9)",
                  fontWeight: 500,
                }}
              >
                {new Date(note.date).toLocaleDateString("en-US", {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                })}
              </span>
              <span
                style={{
                  fontSize: 10,
                  color: errorMessage ? "#dc2626" : "rgba(148,163,184,0.9)",
                  fontWeight: errorMessage ? 600 : 500,
                  textAlign: "right",
                }}
                role="status"
              >
                {errorMessage ?? "Auto-saves while you edit"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function getRevisionViewerHeroWord(video: RevisionVideo) {
  const fallbackLabel = video.thumbnailLabel.trim() || video.title.trim() || "study";
  return fallbackLabel.split(/\s+/)[0].slice(0, 8).toLowerCase();
}

function PlaylistPlayIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className={className} fill="currentColor">
      <path d="M6.6 4.85c0-.72.78-1.17 1.4-.8l8 4.85c.6.37.6 1.23 0 1.6l-8 4.85c-.62.37-1.4-.08-1.4-.8V4.85Z" />
    </svg>
  );
}

function PlaylistCloseIcon() {
  return (
    <svg aria-hidden viewBox="0 0 20 20" className="h-6 w-6" fill="none">
      <path
        d="M5 5 15 15"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M15 5 5 15"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

function PlaylistEmptySlateIcon() {
  return (
    <svg aria-hidden viewBox="0 0 28 28" className="h-14 w-14" fill="none">
      <path
        d="M5.5 8.25h17v13a1.75 1.75 0 0 1-1.75 1.75H7.25A1.75 1.75 0 0 1 5.5 21.25v-13Z"
        fill="currentColor"
        opacity="0.92"
      />
      <path d="M5.5 8.25 9 4.5h10l3.5 3.75" stroke="currentColor" strokeWidth="1.8" />
      <path d="M9.25 12h9.5" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M9.25 16h9.5" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M9.25 20h5.25" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

function RevisionPlaylistViewer({
  playlist,
  onClose,
  activeVideoActionId,
  onOpenVideoActions,
  onCloseVideoActions,
  onToggleVideoPin,
  onEditVideo,
  onDeleteVideo,
}: {
  playlist: RevisionItem;
  onClose: () => void;
  activeVideoActionId: string | null;
  onOpenVideoActions: (videoId: string) => void;
  onCloseVideoActions: () => void;
  onToggleVideoPin: (videoId: string, pinned: boolean) => void;
  onEditVideo: (videoId: string) => void;
  onDeleteVideo: (videoId: string) => void;
}) {
  const playlistVideos = getRevisionPlaylistVideos(playlist);
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(
    playlistVideos[0]?.id ?? null,
  );

  const closeViewerFromEscape = useEffectEvent(() => {
    onClose();
  });

  useEffect(() => {
    function handleEscapeKey(event: KeyboardEvent) {
      if (event.key !== "Escape") {
        return;
      }

      event.preventDefault();
      closeViewerFromEscape();
    }

    document.addEventListener("keydown", handleEscapeKey);
    return () => {
      document.removeEventListener("keydown", handleEscapeKey);
    };
  }, []);

  useEffect(() => {
    const previousHtmlOverflow = document.documentElement.style.overflow;
    const previousBodyOverflow = document.body.style.overflow;

    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";

    return () => {
      document.documentElement.style.overflow = previousHtmlOverflow;
      document.body.style.overflow = previousBodyOverflow;
    };
  }, []);

  if (!playlistVideos.length) {
    return (
      <div
        className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm"
        onClick={onClose}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${playlist.title} playlist`}
          className="relative w-full max-w-sm rounded-[32px] bg-white px-8 py-10 text-center shadow-[0_35px_90px_rgba(15,23,42,0.35)] ring-1 ring-slate-200"
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-950"
            aria-label="Close empty playlist dialog"
          >
            <PlaylistCloseIcon />
          </button>

          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[28px] bg-slate-100 text-slate-700">
            <PlaylistEmptySlateIcon />
          </div>
          <h2 className="mt-6 text-2xl font-black text-slate-950">No videos in this playlist</h2>
          <p className="mt-3 text-base text-slate-500">
            Add videos to start your revision session.
          </p>
          <button
            type="button"
            className="mt-7 inline-flex rounded-2xl bg-gradient-to-r from-indigo-600 to-blue-600 px-5 py-3 text-sm font-bold text-white shadow-[0_16px_30px_rgba(59,130,246,0.28)] transition hover:scale-[1.01]"
          >
            + Add Video
          </button>
        </div>
      </div>
    );
  }

  const selectedVideo =
    playlistVideos.find((video) => video.id === selectedVideoId) ?? playlistVideos[0];
  const heroWord = getRevisionViewerHeroWord(selectedVideo);

  return (
    <div
      className="fixed inset-0 z-[70] overflow-y-auto overscroll-y-contain bg-slate-950/55 backdrop-blur-sm [scroll-behavior:smooth] [-webkit-overflow-scrolling:touch] xl:overflow-hidden"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${playlist.title} playlist`}
        className="flex min-h-full w-full flex-col bg-white xl:h-full xl:flex-row xl:overflow-hidden"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="shrink-0 bg-[#17191f] p-3 sm:p-5 xl:flex-1">
          <div className="relative flex min-h-[20rem] w-full items-center justify-center overflow-hidden bg-[#202228] px-6 py-12 text-white sm:min-h-[24rem] sm:px-10 xl:h-full xl:min-h-0 xl:flex-1">
            <div
              className={`absolute left-[8%] top-[10%] h-44 w-44 rounded-full bg-gradient-to-br ${selectedVideo.thumbnailClass} opacity-20 blur-3xl`}
            />
            <div
              className={`absolute bottom-[8%] right-[10%] h-52 w-52 rounded-full bg-gradient-to-br ${selectedVideo.thumbnailClass} opacity-25 blur-3xl`}
            />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.08),transparent_38%)]" />
            <div
              className={`absolute left-[12%] top-[18%] flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br ${selectedVideo.thumbnailClass} text-white shadow-[0_18px_42px_rgba(0,0,0,0.35)] sm:h-24 sm:w-24`}
            >
              <PlaylistPlayIcon className="ml-1 h-8 w-8" />
            </div>

            <span className="select-none text-[clamp(4.2rem,15vw,11rem)] font-black lowercase tracking-[-0.1em] text-white/12">
              {heroWord}
            </span>

            <div className="absolute inset-x-0 bottom-0 border-t border-white/10 bg-slate-950/45 px-5 py-5 backdrop-blur-sm sm:px-7 sm:py-6">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[0.68rem] font-black uppercase tracking-[0.28em] text-white/45">
                    {playlist.title}
                  </p>
                  <h2 className="mt-2 text-2xl font-black leading-tight text-white sm:text-3xl">
                    {selectedVideo.title}
                  </h2>
                  <p className="mt-2 text-base text-white/65">{selectedVideo.source}</p>
                </div>
                <span className="shrink-0 rounded-full bg-white/12 px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/10">
                  {selectedVideo.duration}
                </span>
              </div>
            </div>
          </div>
        </div>

        <aside className="flex w-full flex-col border-t border-slate-200 bg-white xl:min-h-0 xl:max-w-[31rem] xl:border-l xl:border-t-0">
          <div className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 px-5 py-5 backdrop-blur-md sm:px-6">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h2 className="text-3xl font-black tracking-tight text-slate-950">
                  {playlist.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-950"
                aria-label="Close playlist viewer"
              >
                <PlaylistCloseIcon />
              </button>
            </div>
          </div>

          <div className="space-y-2 px-3 py-3 pb-6 sm:px-4 xl:min-h-0 xl:flex-1 xl:overflow-y-auto xl:overscroll-contain xl:[scrollbar-gutter:stable] xl:[scroll-behavior:smooth] xl:[scroll-padding-top:1rem]">
            {playlistVideos.map((video) => {
              const isSelected = video.id === selectedVideo.id;
              const isPinned = Boolean(video.pinned);

              return (
                <div
                  key={video.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedVideoId(video.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setSelectedVideoId(video.id);
                    }
                  }}
                  className={`relative flex w-full items-start gap-3 rounded-[22px] px-3 py-3 text-left transition ${
                    isSelected
                      ? "bg-slate-100 shadow-[0_10px_24px_rgba(15,23,42,0.08)]"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <div
                    className={`relative h-16 w-28 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br ${video.thumbnailClass} text-white`}
                  >
                    <div className="absolute inset-0 bg-[linear-gradient(140deg,rgba(255,255,255,0.18),transparent_45%,rgba(15,23,42,0.28))]" />
                    <span className="absolute left-2 top-2 text-[0.62rem] font-black uppercase tracking-[0.16em] text-white/95">
                      {video.thumbnailLabel}
                    </span>
                    <span className="absolute bottom-2 right-2 rounded-md bg-slate-950/65 px-1.5 py-0.5 text-[0.7rem] font-bold">
                      {video.duration}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1 pt-0.5">
                    <p className="line-clamp-2 text-[1.05rem] font-bold leading-snug text-slate-900">
                      {video.title}
                    </p>
                    <p className="mt-1 text-sm text-slate-500">{video.source}</p>
                  </div>

                  <div className="mt-0.5 flex shrink-0 items-center gap-1 self-start">
                    <PushPin
                      active={isPinned}
                      onClick={(event) => {
                        event.stopPropagation();
                        onToggleVideoPin(video.id, !isPinned);
                      }}
                      className="h-9 w-9 rounded-full"
                      hoverClassName="hover:bg-slate-200/70"
                      activeClassName="bg-slate-200/80 text-slate-900"
                      inactiveClassName="text-slate-300 hover:text-slate-500"
                      activeLabel="Unpin video"
                      inactiveLabel="Pin video"
                    />
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        onOpenVideoActions(video.id);
                      }}
                      className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-900"
                      aria-label={`Open video actions for ${video.title}`}
                    >
                      <MoreVerticalIcon />
                    </button>
                  </div>

                  {activeVideoActionId === video.id ? (
                    <CompactVideoActionMenu
                      onClose={onCloseVideoActions}
                      onEdit={() => onEditVideo(video.id)}
                      onDelete={() => onDeleteVideo(video.id)}
                    />
                  ) : null}
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}

function RevisionPanel({
  revisionItems,
  searchQuery,
  onSearchChange,
  onSearchCancel,
  onTogglePin,
  onToggleVideoPin,
  onRenamePlaylist,
  onRenameVideo,
  onDeletePlaylist,
  onDeleteVideo,
}: {
  revisionItems: AcademyData["revision"];
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onSearchCancel: () => void;
  onTogglePin: (revisionId: string, pinned: boolean) => void;
  onToggleVideoPin: (revisionId: string, videoId: string, pinned: boolean) => void;
  onRenamePlaylist: (revisionId: string, title: string, pinned?: boolean) => void;
  onRenameVideo: (revisionId: string, videoId: string, title: string) => void;
  onDeletePlaylist: (revisionId: string) => void;
  onDeleteVideo: (revisionId: string, videoId: string) => void;
}) {
  const [actionSheetPlaylistId, setActionSheetPlaylistId] = useState<string | null>(null);
  const [playlistBeingRenamedId, setPlaylistBeingRenamedId] = useState<string | null>(null);
  const [selectedRevisionId, setSelectedRevisionId] = useState<string | null>(null);
  const [actionSheetVideoTarget, setActionSheetVideoTarget] = useState<{
    playlistId: string;
    videoId: string;
  } | null>(null);
  const [videoBeingRenamedTarget, setVideoBeingRenamedTarget] = useState<{
    playlistId: string;
    videoId: string;
  } | null>(null);
  const [pendingDeleteTarget, setPendingDeleteTarget] = useState<
    | { kind: "playlist"; playlistId: string }
    | { kind: "video"; playlistId: string; videoId: string }
    | null
  >(null);
  const actionSheetPlaylist =
    revisionItems.find((item) => item.id === actionSheetPlaylistId) ?? null;
  const playlistBeingRenamed =
    revisionItems.find((item) => item.id === playlistBeingRenamedId) ?? null;
  const selectedRevision =
    revisionItems.find((item) => item.id === selectedRevisionId) ?? null;
  const videoBeingRenamedPlaylist = videoBeingRenamedTarget
    ? revisionItems.find((item) => item.id === videoBeingRenamedTarget.playlistId) ?? null
    : null;
  const videoBeingRenamed =
    videoBeingRenamedPlaylist && videoBeingRenamedTarget
      ? getRevisionPlaylistVideos(videoBeingRenamedPlaylist).find(
          (video) => video.id === videoBeingRenamedTarget.videoId,
        ) ?? null
      : null;
  const pendingDeletePlaylist =
    pendingDeleteTarget?.kind === "playlist"
      ? revisionItems.find((item) => item.id === pendingDeleteTarget.playlistId) ?? null
      : null;
  const pendingDeleteVideoPlaylist =
    pendingDeleteTarget?.kind === "video"
      ? revisionItems.find((item) => item.id === pendingDeleteTarget.playlistId) ?? null
      : null;
  const pendingDeleteVideo =
    pendingDeleteVideoPlaylist && pendingDeleteTarget?.kind === "video"
      ? getRevisionPlaylistVideos(pendingDeleteVideoPlaylist).find(
          (video) => video.id === pendingDeleteTarget.videoId,
        ) ?? null
      : null;
  const normalizedSearchQuery = searchQuery.trim();
  const hasActiveSearch = normalizedSearchQuery.length > 0;

  return (
    <section className="space-y-6 sm:space-y-8">
      <div className="flex flex-col gap-4 pb-2 sm:pb-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <h1 className="text-4xl font-black tracking-tight text-slate-950 sm:text-5xl">Revision</h1>
          <p className="mt-3 text-base text-slate-700 sm:text-lg">
            Your curated learning playlists and study modules.
          </p>
        </div>
        <div className="flex w-full min-w-0 lg:w-auto lg:min-w-[37rem]">
          <label className="relative block min-w-0 flex-1 sm:max-w-[32rem] lg:w-[32rem] lg:flex-none">
            <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-slate-400 sm:left-5">
              <SearchIcon />
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder="Search playlist"
              className="h-12 w-full rounded-full border border-[#87b8ff] bg-white pl-11 pr-12 text-sm font-medium text-slate-700 shadow-[0_10px_28px_rgba(15,23,42,0.08)] outline-none transition placeholder:text-slate-400 focus:border-[#5fa0ff] focus:ring-4 focus:ring-[#dbeafe] sm:h-14 sm:pl-14 sm:text-[1.05rem]"
            />
            {hasActiveSearch ? (
              <button
                type="button"
                onClick={onSearchCancel}
                className="absolute inset-y-0 right-4 flex items-center text-slate-400 transition hover:text-slate-700"
                aria-label="Clear playlist search"
              >
                <SearchClearIcon />
              </button>
            ) : null}
          </label>
        </div>
      </div>

      {!revisionItems.length ? (
        <div className="rounded-[28px] border border-dashed border-slate-300 bg-white/80 px-6 py-14 text-center shadow-sm">
          {hasActiveSearch ? (
            <>
              <h2 className="text-2xl font-black text-slate-900">No matching playlists</h2>
              <p className="mt-3 text-base text-slate-600">
                No playlists match &quot;{normalizedSearchQuery}&quot;. Tap the X inside search to see all playlists again.
              </p>
            </>
          ) : (
            <>
              <h2 className="text-2xl font-black text-slate-900">No revision playlists</h2>
              <p className="mt-3 text-base text-slate-600">
                Add playlists here to start building your revision board.
              </p>
            </>
          )}
        </div>
      ) : (
        <div className="grid gap-x-5 gap-y-8 md:grid-cols-2 xl:grid-cols-3">
          {revisionItems.map((item) => {
            const isPinned = item.pinned;
            const theme = getRevisionThumbnailTheme(item.id, isPinned);
            const videoCount = getRevisionVideoCount(item);

            return (
              <article
                key={item.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedRevisionId(item.id)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setSelectedRevisionId(item.id);
                  }
                }}
                className="group max-w-[24rem] cursor-pointer transition"
              >
                <div
                  className={`relative aspect-[16/9] overflow-hidden rounded-[28px] bg-gradient-to-br shadow-[0_20px_40px_rgba(15,23,42,0.12)] transition duration-300 group-hover:-translate-y-1 group-hover:shadow-[0_28px_55px_rgba(15,23,42,0.18)] ${theme.shellClass}`}
                >
                  <div className="absolute inset-0">
                    <div
                      className={`absolute -left-8 top-4 h-32 w-32 rounded-full blur-2xl ${theme.accentClass}`}
                    />
                    <div
                      className={`absolute -right-10 bottom-0 h-36 w-36 rounded-full blur-3xl ${theme.accentClass}`}
                    />
                    <div className="absolute inset-y-0 left-[28%] w-px bg-white/18" />
                    <div className="absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-white/18 to-transparent" />
                  </div>

                  <div className="relative flex h-full flex-col justify-between p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          onTogglePin(item.id, !isPinned);
                        }}
                        className={`inline-flex rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-[0.18em] transition hover:scale-[1.02] ${theme.badgeClass}`}
                      >
                        {isPinned ? "Pinned Playlist" : "Unpinned Playlist"}
                      </button>
                      <PushPin
                        active={isPinned}
                        onClick={(event) => {
                          event.stopPropagation();
                          onTogglePin(item.id, !isPinned);
                        }}
                        className="h-12 w-12 shrink-0 rounded-2xl bg-white/14"
                        hoverClassName="hover:bg-white/22"
                        activeClassName="text-red-400"
                        inactiveClassName="text-white/70 hover:text-white"
                        activeLabel="Unpin playlist"
                        inactiveLabel="Pin playlist"
                      />
                    </div>

                    <div className="max-w-[78%]">
                      <h2 className="line-clamp-3 text-2xl font-black leading-[1.02] tracking-tight sm:text-[2rem]">
                        {item.title}
                      </h2>
                      <p className="mt-2 text-sm text-white/78">
                        Focused revision set for desktop playlist review.
                      </p>
                    </div>

                    <div className="flex items-end justify-between gap-3">
                      <span
                        className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-bold ${theme.badgeClass}`}
                      >
                        <PlaylistStackIcon />
                        {videoCount} videos
                      </span>

                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-slate-950 shadow-lg transition group-hover:translate-x-1">
                        <RevisionNextIcon />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-1 pt-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="min-w-0 flex-1 text-[1.75rem] font-black leading-tight text-slate-950">
                          {item.title}
                        </h3>
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            setActionSheetPlaylistId(item.id);
                          }}
                          className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-900"
                          aria-label={`Open playlist actions for ${item.title}`}
                        >
                          <MoreVerticalIcon />
                        </button>
                      </div>
                      <p className="mt-1 text-base text-slate-500">
                        {videoCount} {videoCount === 1 ? "video" : "videos"} ready for revision
                      </p>
                      <button
                        type="button"
                        onClick={() => setSelectedRevisionId(item.id)}
                        className="mt-2 text-base font-bold text-slate-700 transition hover:text-slate-950"
                      >
                        View full playlist
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {actionSheetPlaylist ? (
        <RevisionActionSheet
          title={actionSheetPlaylist.title}
          editTitle="Edit Title"
          editDescription="Rename this playlist"
          deleteTitle="Delete Playlist"
          deleteDescription="This cannot be undone"
          onClose={() => setActionSheetPlaylistId(null)}
          onEdit={() => {
            setPlaylistBeingRenamedId(actionSheetPlaylist.id);
            setActionSheetPlaylistId(null);
          }}
          onDelete={() => {
            setPendingDeleteTarget({ kind: "playlist", playlistId: actionSheetPlaylist.id });
            setActionSheetPlaylistId(null);
          }}
        />
      ) : null}

      {playlistBeingRenamed ? (
        <EditTitleDialog
          key={playlistBeingRenamed.id}
          dialogTitle="Edit Playlist Title"
          description="Update the title shown on this revision playlist."
          inputLabel="Playlist title"
          placeholder="Enter playlist title"
          title={playlistBeingRenamed.title}
          initialPinned={playlistBeingRenamed.pinned}
          pinLabel="Pin this playlist"
          pinDescription="Turn this on if you want it to stay near the top of Revision."
          onClose={() => setPlaylistBeingRenamedId(null)}
          onSave={({ title, pinned }) => {
            onRenamePlaylist(playlistBeingRenamed.id, title, pinned);
            setPlaylistBeingRenamedId(null);
          }}
        />
      ) : null}

      {videoBeingRenamed && videoBeingRenamedPlaylist ? (
        <EditTitleDialog
          key={videoBeingRenamed.id}
          dialogTitle="Edit Video Title"
          description="Update the title shown for this revision video."
          inputLabel="Video title"
          placeholder="Enter video title"
          title={videoBeingRenamed.title}
          onClose={() => setVideoBeingRenamedTarget(null)}
          onSave={({ title }) => {
            onRenameVideo(videoBeingRenamedPlaylist.id, videoBeingRenamed.id, title);
            setVideoBeingRenamedTarget(null);
          }}
        />
      ) : null}

      {pendingDeletePlaylist ? (
        <ConfirmDeleteDialog
          title="Delete Playlist?"
          message={`Are you sure you want to delete "${pendingDeletePlaylist.title}"?`}
          confirmLabel="Delete Playlist"
          onClose={() => setPendingDeleteTarget(null)}
          onConfirm={() => {
            onDeletePlaylist(pendingDeletePlaylist.id);
            setSelectedRevisionId((currentRevisionId) =>
              currentRevisionId === pendingDeletePlaylist.id ? null : currentRevisionId,
            );
            setPendingDeleteTarget(null);
          }}
        />
      ) : null}

      {pendingDeleteVideo && pendingDeleteVideoPlaylist ? (
        <ConfirmDeleteDialog
          title="Delete Video?"
          message={`Are you sure you want to delete "${pendingDeleteVideo.title}" from "${pendingDeleteVideoPlaylist.title}"?`}
          confirmLabel="Delete Video"
          onClose={() => setPendingDeleteTarget(null)}
          onConfirm={() => {
            onDeleteVideo(pendingDeleteVideoPlaylist.id, pendingDeleteVideo.id);
            setPendingDeleteTarget(null);
          }}
        />
      ) : null}

      {selectedRevision ? (
        <RevisionPlaylistViewer
          key={selectedRevision.id}
          playlist={selectedRevision}
          onClose={() => setSelectedRevisionId(null)}
          activeVideoActionId={
            actionSheetVideoTarget?.playlistId === selectedRevision.id
              ? actionSheetVideoTarget.videoId
              : null
          }
          onOpenVideoActions={(videoId) =>
            setActionSheetVideoTarget({
              playlistId: selectedRevision.id,
              videoId,
            })
          }
          onCloseVideoActions={() => setActionSheetVideoTarget(null)}
          onToggleVideoPin={(videoId, pinned) =>
            onToggleVideoPin(selectedRevision.id, videoId, pinned)
          }
          onEditVideo={(videoId) => {
            setVideoBeingRenamedTarget({
              playlistId: selectedRevision.id,
              videoId,
            });
            setActionSheetVideoTarget(null);
          }}
          onDeleteVideo={(videoId) => {
            setPendingDeleteTarget({
              kind: "video",
              playlistId: selectedRevision.id,
              videoId,
            });
            setActionSheetVideoTarget(null);
          }}
        />
      ) : null}
    </section>
  );
}

function PlaceholderPanel({ label }: { label: string }) {
  return (
    <section className="rounded-[32px] bg-white/90 p-12 text-center shadow-sm ring-1 ring-slate-200">
      <h1 className="text-4xl font-black text-slate-900">{label}</h1>
      <p className="mt-4 text-lg text-slate-600">
        This section is ready for content, while Notes and Revision mirror the provided design.
      </p>
    </section>
  );
}

export function AcademyDashboard({ data, userId }: AcademyDashboardProps) {
  const controller = useAcademyDashboardController(data, userId);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#f5f7fb] text-slate-900">
      <AcademyNavigation
        activeSection={controller.activeSection}
        onSectionChange={controller.setActiveSection}
      />

      <main
        className={`mx-auto w-full max-w-7xl px-5 pt-8 sm:px-8 sm:pt-10 ${
          controller.showFloatingAction ? "pb-32 sm:pb-10" : "pb-8 sm:pb-10"
        }`}
      >
        {controller.activeSection === "notes" ? (
          <NotesPanel
            notes={controller.visibleNotes}
            totalNotesCount={controller.notes.length}
            onNoteOpen={controller.openNote}
            onNoteTogglePin={(noteId, pinned) => {
              void controller.updateNote(noteId, { pinned }).catch((error) => {
                showNoteAlert(getNotePersistenceErrorMessage("save", error));
              });
            }}
            onNoteDelete={controller.deleteNote}
            statusMessage={controller.notesStatusMessage}
            setupMessage={controller.notesSetupMessage}
            searchQuery={controller.notesSearchQuery}
            onSearchChange={controller.setNotesSearchQuery}
            onSearchCancel={controller.clearNotesSearch}
          />
        ) : null}

        {controller.activeSection === "revision" ? (
          <RevisionPanel
            revisionItems={controller.visibleRevision}
            searchQuery={controller.revisionSearchQuery}
            onSearchChange={controller.setRevisionSearchQuery}
            onSearchCancel={controller.clearRevisionSearch}
            onTogglePin={controller.toggleRevisionPin}
            onToggleVideoPin={controller.toggleRevisionVideoPin}
            onRenamePlaylist={controller.renameRevision}
            onRenameVideo={controller.renameRevisionVideo}
            onDeletePlaylist={controller.deleteRevision}
            onDeleteVideo={controller.deleteRevisionVideo}
          />
        ) : null}

        {controller.activeSection === "dashboard" ? <PlaceholderPanel label="Dashboard" /> : null}
        {controller.activeSection === "sessions" ? <PlaceholderPanel label="Sessions" /> : null}
        {controller.activeSection === "news" ? <PlaceholderPanel label="News" /> : null}
        {controller.activeSection === "profile" ? <PlaceholderPanel label="Profile" /> : null}
      </main>

      <AddNoteModal
        isOpen={controller.isAddNoteOpen}
        onClose={controller.closeAddNoteModal}
        onSubmit={controller.addNote}
      />

      <AddRevisionPlaylistDialog
        isOpen={controller.isAddRevisionOpen}
        onClose={controller.closeAddRevisionModal}
        onCreate={controller.addRevision}
      />

      {controller.selectedNote ? (
        <NoteDetailModal
          key={controller.selectedNote.id}
          note={controller.selectedNote}
          onClose={controller.closeNote}
          onSave={controller.updateNote}
        />
      ) : null}

      {controller.showFloatingAction ? (
        <FloatingActionButton
          onClick={
            controller.activeSection === "revision"
              ? controller.openAddRevisionModal
              : controller.openAddNoteModal
          }
          label={controller.activeSection === "revision" ? "Add playlist" : "Add note"}
        />
      ) : null}
    </div>
  );
}
