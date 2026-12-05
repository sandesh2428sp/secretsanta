import { NextResponse } from "next/server";
import { createServerSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/server";
import { createAdminClient, isServiceRoleConfigured } from "@/lib/supabase/admin";
import { validateRegistrationInput } from "@/lib/utils";

export async function POST(request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured. Please add your Supabase credentials to .env.local." },
      { status: 503 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const validation = validateRegistrationInput(body);
  if (!validation.valid) {
    return NextResponse.json(
      { error: "Please fix the highlighted form errors.", errors: validation.errors },
      { status: 400 }
    );
  }

  const { name, email, password, wishlist, gift_preferences } = validation.sanitized;

  try {
    const useAdmin = isServiceRoleConfigured();
    const supabase = await createServerSupabaseClient();
    const db = useAdmin ? createAdminClient() : supabase;

    // 1. Check registration status
    const { data: settings, error: settingsErr } = await db
      .from("app_settings")
      .select("registration_open, assignments_generated")
      .eq("id", 1)
      .maybeSingle();

    if (settingsErr) {
      return NextResponse.json(
        { error: "Database schema not initialized. Please run supabase/setup.sql in Supabase SQL Editor." },
        { status: 500 }
      );
    }

    if (!settings?.registration_open || settings?.assignments_generated) {
      return NextResponse.json(
        { error: "Registration is currently closed for Secret Santa 2026." },
        { status: 403 }
      );
    }

    // 2. Prevent duplicate email registrations
    if (useAdmin) {
      const { data: existingParticipant } = await db
        .from("participants")
        .select("id")
        .ilike("email", email)
        .maybeSingle();

      if (existingParticipant) {
        return NextResponse.json(
          {
            error: "This email is already registered for Secret Santa 2026. Please log in instead.",
            errors: { email: "Email already registered." },
          },
          { status: 409 }
        );
      }

      // Create confirmed auth user via admin API
      const { data: createdUser, error: createUserError } = await db.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: name },
      });

      if (createUserError || !createdUser?.user) {
        const msg = createUserError?.message || "Unable to create user account.";
        const isDuplicate = msg.toLowerCase().includes("already") || msg.toLowerCase().includes("exists");
        return NextResponse.json(
          {
            error: isDuplicate
              ? "An account with this email already exists. Please log in instead."
              : msg,
            ...(isDuplicate ? { errors: { email: "Email already registered." } } : {}),
          },
          { status: isDuplicate ? 409 : 400 }
        );
      }

      const userId = createdUser.user.id;

      // Ensure participant role exists
      await db
        .from("user_roles")
        .upsert({ user_id: userId, role: "participant" }, { onConflict: "user_id" });

      // Insert participant profile
      const { error: participantError } = await db.from("participants").insert({
        id: userId,
        name,
        email,
        wishlist,
        gift_preferences,
      });

      if (participantError) {
        // Roll back auth user to prevent orphaned records
        await db.auth.admin.deleteUser(userId).catch(() => {});
        return NextResponse.json(
          { error: participantError.message || "Failed to save participant details." },
          { status: 500 }
        );
      }

      // Sign in via SSR client so session cookies are set immediately
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        return NextResponse.json(
          {
            message: "Registration complete! Please sign in with your new credentials.",
            requiresLogin: true,
          },
          { status: 201 }
        );
      }

      return NextResponse.json(
        { message: "Registration successful! Welcome to Secret Santa 2026." },
        { status: 201 }
      );
    }

    // Fallback path if SUPABASE_SERVICE_ROLE_KEY is not set
    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name },
      },
    });

    if (signUpError || !signUpData?.user) {
      return NextResponse.json(
        { error: signUpError?.message || "Unable to register user." },
        { status: 400 }
      );
    }

    const { error: insertErr } = await supabase.from("participants").insert({
      id: signUpData.user.id,
      name,
      email,
      wishlist,
      gift_preferences,
    });

    if (insertErr) {
      return NextResponse.json(
        { error: insertErr.message || "Could not save participant profile." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        message: signUpData.session
          ? "Registration successful! Welcome to Secret Santa 2026."
          : "Account created! Please check your email to confirm, then sign in.",
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Unexpected error during registration." },
      { status: 500 }
    );
  }
}
