import { supabase, unwrap } from "../config/database.js";

export const getSetting = async (key) => {
  const row = unwrap(
    await supabase
      .from("store_settings")
      .select("setting_value")
      .eq("setting_key", key)
      .maybeSingle()
  );
  return row?.setting_value || null;
};

export const setSetting = async (key, value, description) => {
  const payload = {
    setting_key: key,
    setting_value: value,
    updated_at: new Date().toISOString(),
  };
  if (description !== undefined) {
    payload.description = description || null;
  }

  return unwrap(
    await supabase
      .from("store_settings")
      .upsert(payload, { onConflict: "setting_key" })
      .select("*")
      .single()
  );
};

export const listSettings = async () =>
  unwrap(
    await supabase
      .from("store_settings")
      .select("*")
      .order("setting_key", { ascending: true })
  );

export const getOperationalSettings = async () => {
  const op = (await getSetting("operational_settings")) || {};
  return { allow_pickup: true, allow_delivery: true, delivery_fee: 15000, ...op };
};
