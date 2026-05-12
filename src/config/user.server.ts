import "server-only";

import { getSupabaseClient, isSupabaseConfigured } from "@/src/lib/supabase";

import { resolveUserId } from "@/src/config/user";

type PublicUserRecord = {
  id: string;
};

export async function getNotesUserId(preferredUserId?: string | null): Promise<string | null> {
  const configuredUserId = resolveUserId(preferredUserId);

  if (!isSupabaseConfigured()) {
    return configuredUserId;
  }

  const supabase = getSupabaseClient();

  if (configuredUserId) {
    try {
      const { data, error } = await supabase
        .from("users")
        .select("id")
        .eq("id", configuredUserId)
        .limit(1);

      if (error) {
        console.warn("Could not validate NOTES_USER_ID against Supabase users:", error);
        return configuredUserId;
      }

      if (data?.length) {
        return configuredUserId;
      }

      console.warn(
        `Configured NOTES_USER_ID "${configuredUserId}" was not found in the public users table. Falling back to auto-detection.`,
      );
    } catch (error) {
      console.warn("Could not validate NOTES_USER_ID against Supabase users:", error);
      return configuredUserId;
    }
  }

  try {
    const { data, error } = await supabase.from("users").select("id").limit(2);

    if (error) {
      console.warn("Could not auto-detect a notes user from Supabase:", error);
      return null;
    }

    const users = (data as PublicUserRecord[] | null) ?? [];

    if (users.length === 1) {
      return resolveUserId(users[0].id);
    }

    if (users.length > 1) {
      console.warn(
        "Multiple public users were found in Supabase. Set NOTES_USER_ID in .env.local so notes are linked to the intended user.",
      );
    }

    return null;
  } catch (error) {
    console.warn("Could not auto-detect a notes user from Supabase:", error);
    return null;
  }
}
