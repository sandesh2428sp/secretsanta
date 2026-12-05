import { createServerSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { createAdminClient, isServiceRoleConfigured } from "@/lib/supabase/admin";

/**
 * Retrieves the currently authenticated user, their participant profile, and role.
 * All authorization checks must rely on this server-side verification.
 */
export async function getCurrentSessionContext() {
  if (!isSupabaseConfigured()) {
    return {
      configured: false,
      user: null,
      role: null,
      isAdmin: false,
      participant: null,
    };
  }

  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return {
        configured: true,
        user: null,
        role: null,
        isAdmin: false,
        participant: null,
      };
    }

    const dbClient = isServiceRoleConfigured() ? createAdminClient() : supabase;

    const [{ data: roleRow }, { data: participant }] = await Promise.all([
      dbClient
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle(),
      dbClient
        .from("participants")
        .select("id, name, email, wishlist, gift_preferences, created_at, updated_at")
        .eq("id", user.id)
        .maybeSingle(),
    ]);

    const role = roleRow?.role || "participant";

    return {
      configured: true,
      user,
      role,
      isAdmin: role === "admin",
      participant: participant || null,
    };
  } catch {
    return {
      configured: true,
      user: null,
      role: null,
      isAdmin: false,
      participant: null,
    };
  }
}

/**
 * Strict server-side admin guard for API route handlers.
 */
export async function requireAdminUser() {
  if (!isSupabaseConfigured()) {
    return { ok: false, status: 503, error: "Supabase is not configured yet." };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return { ok: false, status: 401, error: "Authentication required." };
  }

  const dbClient = isServiceRoleConfigured() ? createAdminClient() : supabase;
  const { data: roleRow, error: roleError } = await dbClient
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  if (roleError || roleRow?.role !== "admin") {
    return { ok: false, status: 403, error: "Forbidden: Admin role required." };
  }

  return { ok: true, user, supabase, adminClient: dbClient };
}
