import { randomInt } from "node:crypto";

// Kode pesanan format: PO-YYYYMMDD-XXXX
export const generateOrderCode = () => {
  const now = new Date();
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const datePart = formatter.format(now).replaceAll("-", "");
  const rand = randomInt(1000, 9999);
  return `PO-${datePart}-${rand}`;
};

export const round2 = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;