import { supabase, unwrap } from "../config/database.js";

const PUBLIC_FIELDS =
  "id, name, whatsapp, email, email_verified, phone_verified, auth_provider, created_at";

export const findByEmail = async (email) =>
  unwrap(
    await supabase
      .from("customers")
      .select("*")
      .eq("email", email.toLowerCase())
      .maybeSingle()
  );

export const findByPhone = async (phone) =>
  unwrap(
    await supabase
      .from("customers")
      .select("*")
      .eq("whatsapp", phone)
      .order("id", { ascending: true })
      .limit(1)
      .maybeSingle()
  );

export const findById = async (id) =>
  unwrap(
    await supabase
      .from("customers")
      .select(PUBLIC_FIELDS)
      .eq("id", id)
      .maybeSingle()
  );

export const findByIdWithPassword = async (id) =>
  unwrap(
    await supabase
      .from("customers")
      .select("*")
      .eq("id", id)
      .maybeSingle()
  );

export const findByVerificationToken = async (token) =>
  unwrap(
    await supabase
      .from("customers")
      .select("*")
      .eq("verification_token", token)
      .gt("verification_expires", new Date().toISOString())
      .maybeSingle()
  );

export const createCustomer = async ({
  name,
  whatsapp,
  email,
  password_hash,
  auth_provider = "local",
}) =>
  unwrap(
    await supabase
      .from("customers")
      .insert({
        name,
        whatsapp,
        email: email?.toLowerCase() || null,
        password_hash,
        auth_provider,
        email_verified: Boolean(email),
        phone_verified: true,
      })
      .select(PUBLIC_FIELDS)
      .single()
  );

export const updateCustomer = async (id, updates) => {
  const payload = {};
  for (const [key, value] of Object.entries(updates)) {
    if (value !== undefined) {
      payload[key] = value;
    }
  }

  if (Object.keys(payload).length === 0) return null;
  payload.updated_at = new Date().toISOString();

  return unwrap(
    await supabase
      .from("customers")
      .update(payload)
      .eq("id", id)
      .select(PUBLIC_FIELDS)
      .maybeSingle()
  );
};

export const setVerificationToken = async (id, token, expiresAt) =>
  unwrap(
    await supabase
      .from("customers")
      .update({
        verification_token: token,
        verification_expires:
          expiresAt instanceof Date ? expiresAt.toISOString() : expiresAt,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("id")
      .maybeSingle()
  );

export const verifyEmail = async (id) =>
  unwrap(
    await supabase
      .from("customers")
      .update({
        email_verified: true,
        verification_token: null,
        verification_expires: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("id, email_verified")
      .maybeSingle()
  );

export const verifyPhone = async (id) =>
  unwrap(
    await supabase
      .from("customers")
      .update({
        phone_verified: true,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("id, phone_verified")
      .maybeSingle()
  );

export const updatePassword = async (id, password_hash) =>
  unwrap(
    await supabase
      .from("customers")
      .update({
        password_hash,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select("id")
      .maybeSingle()
  );

export const findOrCreateCustomer = async ({ name, whatsapp, email }) => {
  const existing = await findByPhone(whatsapp);
  if (existing) return existing;

  return unwrap(
    await supabase
      .from("customers")
      .insert({
        name,
        whatsapp,
        email: email?.toLowerCase() || null,
      })
      .select(PUBLIC_FIELDS)
      .single()
  );
};
