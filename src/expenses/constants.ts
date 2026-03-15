// ─── constants.ts ─────────────────────────────────────────────────────────────

import type { ExpenseFormState } from "./types";   // ← must be at the top

export const SITE_OPTIONS = [
  { label: "Iligan Branch", sub: "Iligan City, Lanao del Norte" },
  { label: "Molave Branch", sub: "Molave, Zamboanga del Sur"    },
];

export const CATEGORIES = [
  "Materials", "Labor", "Equipment", "Transportation",
  "Subcontractor", "Permits & Fees", "Utilities", "Office", "Other",
];

export const DEFAULT_EXPENSE_FORM: ExpenseFormState = {
  project_id:  "",
  title:       "",
  amount:      "",
  category:    "Materials",
  date:        new Date().toISOString().split("T")[0],
  notes:       "",
  receipt_url: "",
};

export const fmt = (n: number) =>
  new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(n);

export const fmtDate = (d: string) =>
  new Date(d + "T00:00:00").toLocaleDateString("en-PH", {
    year: "numeric", month: "short", day: "numeric",
  });

export const initial = (name: string) =>
  name ? name.trim().charAt(0).toUpperCase() : "?";