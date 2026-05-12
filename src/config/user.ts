export const NOTES_USER_SETUP_MESSAGE =
  "Notes are not configured yet. Set NOTES_USER_ID in .env.local to a real public users.id value so the app knows which user's notes to load.";

export const DEMO_NOTES_USER_ID = "demo-local-user";
export const DEMO_NOTES_STATUS_MESSAGE =
  "Showing demo notes locally on this device. Add, edit, and delete notes here, then configure NOTES_USER_ID later if you want Supabase sync.";

export function resolveUserId(userId?: string | null): string | null {
  const normalizedUserId = userId?.trim();

  return normalizedUserId ? normalizedUserId : null;
}
