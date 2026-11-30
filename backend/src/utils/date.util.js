import { ApiError } from "../middlewares/error.middleware.js";

const TIMEZONE = "Asia/Jakarta";

// Mengembalikan tanggal (YYYY-MM-DD) "hari ini" menurut zona Asia/Jakarta.
export const todayInJakarta = () => {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(new Date());
};

const addDays = (dateStr, days) => {
  const d = new Date(`${dateStr}T00:00:00+07:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
};

// Tanggal penerimaan paling awal yang diizinkan (H-N).
export const getMinimumOrderDate = (minimumDays = 3) =>
  addDays(todayInJakarta(), minimumDays);

export const isValidPreOrderDate = (selectedDate, minimumDays = 3) =>
  selectedDate >= getMinimumOrderDate(minimumDays);

export const assertPreOrderDate = (selectedDate, minimumDays = 3) => {
  if (!selectedDate || !isValidPreOrderDate(selectedDate, minimumDays)) {
    throw new ApiError(
      400,
      `Tanggal penerimaan minimal H-${minimumDays} dari hari ini (paling awal ${getMinimumOrderDate(minimumDays)})`
    );
  }
};

export { addDays, todayInJakarta as todayJakarta };