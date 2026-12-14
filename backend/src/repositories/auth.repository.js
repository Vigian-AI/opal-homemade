import { supabase, unwrap } from "../config/database.js";

export const findByEmail = async (email) =>
  unwrap(
    await supabase
      .from("admins")
      .select("*")
      .eq("email", email)
      .maybeSingle()
  );

export const findById = async (id) =>
  unwrap(
    await supabase
      .from("admins")
      .select("id, name, email, role, is_active")
      .eq("id", id)
      .maybeSingle()
  );

export const listAdmins = async () =>
  unwrap(
    await supabase
      .from("admins")
      .select("id, name, email, role, is_active, created_at")
      .order("id", { ascending: true })
  );

export const createAdmin = async ({ name, email, password_hash, role }) =>
  unwrap(
    await supabase
      .from("admins")
      .insert({
        name,
        email,
        password_hash,
        role: role || "admin",
      })
      .select("id, name, email, role, is_active, created_at")
      .single()
  );

export const updateAdminActive = async (id, isActive) =>
  unwrap(
    await supabase
      .from("admins")
      .update({
        is_active: isActive,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("id, name, email, role, is_active")
      .maybeSingle()
  );
