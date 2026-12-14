import { supabase, unwrap } from "../config/database.js";
import { getMinimumOrderDate } from "../utils/date.util.js";

export const listAvailable = async (minimumDays = 3) => {
  const minDate = getMinimumOrderDate(minimumDays);
  const rows = unwrap(
    await supabase
      .from("order_schedules")
      .select("id, schedule_date, start_time, end_time, capacity, reserved_orders")
      .eq("is_active", true)
      .gte("schedule_date", minDate)
      .order("schedule_date", { ascending: true })
      .order("start_time", { ascending: true })
  );

  return rows
    .filter((s) => Number(s.reserved_orders) < Number(s.capacity))
    .map((s) => ({
      ...s,
      remaining: Number(s.capacity) - Number(s.reserved_orders),
    }));
};

export const listAll = async () => {
  const rows = unwrap(
    await supabase
      .from("order_schedules")
      .select("id, schedule_date, start_time, end_time, capacity, reserved_orders, is_active")
      .order("schedule_date", { ascending: false })
      .order("start_time", { ascending: true })
  );

  return rows.map((s) => ({
    ...s,
    remaining: Number(s.capacity) - Number(s.reserved_orders),
  }));
};

export const createSchedule = async (data) => {
  const { schedule_date, start_time, end_time, capacity } = data;
  return unwrap(
    await supabase
      .from("order_schedules")
      .insert({ schedule_date, start_time, end_time, capacity })
      .select("*")
      .single()
  );
};

export const setScheduleActive = async (id, isActive) =>
  unwrap(
    await supabase
      .from("order_schedules")
      .update({ is_active: isActive })
      .eq("id", id)
      .select("*")
      .maybeSingle()
  );

export const deleteSchedule = async (id) => {
  unwrap(await supabase.from("order_schedules").delete().eq("id", id));
};

export const getPreorderRules = async () => {
  const row = unwrap(
    await supabase
      .from("store_settings")
      .select("setting_value")
      .eq("setting_key", "preorder_rules")
      .maybeSingle()
  );
  return (
    row?.setting_value || {
      minimum_days: 3,
      dp_percentage: 50,
      payment_expiry_hours: 2,
    }
  );
};
