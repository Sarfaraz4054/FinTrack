// Change these two lines to switch currency (for example "USD" and "en-US").
export const CURRENCY = "INR";
export const LOCALE = "en-IN";

const money = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: CURRENCY,
  maximumFractionDigits: 2,
});
const compact = new Intl.NumberFormat(LOCALE, { notation: "compact", maximumFractionDigits: 1 });

export const formatMoney = (value) => money.format(Number(value) || 0);
export const formatCompact = (value) => compact.format(Number(value) || 0);

export const formatDate = (iso) =>
  iso
    ? new Date(`${iso}T00:00:00`).toLocaleDateString(LOCALE, {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "-";

// Today as YYYY-MM-DD in the user's local time zone
export const todayISO = () => new Date().toLocaleDateString("en-CA");

// <input type="month"> uses "2026-12"
export const currentMonthValue = () => todayISO().slice(0, 7);
export const parseMonthValue = (value) => {
  const [year, month] = value.split("-").map(Number);
  return { year, month };
};
export const monthLabel = (value) => {
  const { year, month } = parseMonthValue(value);
  return new Date(year, month - 1, 1).toLocaleDateString(LOCALE, { month: "long", year: "numeric" });
};

export const PAYMENT_METHODS = [
  { value: "cash", label: "Cash" },
  { value: "card", label: "Card" },
  { value: "upi", label: "UPI" },
  { value: "bank_transfer", label: "Bank transfer" },
  { value: "other", label: "Other" },
];
export const paymentLabel = (value) =>
  PAYMENT_METHODS.find((m) => m.value === value)?.label ?? value;
