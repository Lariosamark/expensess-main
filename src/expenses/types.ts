// ─── types.ts ─────────────────────────────────────────────────────────────────

export type Site = {
  id: string;
  name: string;
  created_at: string;
};

export type Project = {
  id: string;
  site_id: string;
  name: string;
  description?: string;
  employee_name: string;
  budget: number;          // allocated budget in PHP
  created_at: string;
};

export type Expense = {
  id: string;
  project_id: string;
  title: string;
  amount: number;
  category: string;
  date: string;
  notes?: string;
  receipt_url?: string;
  created_at: string;
};

export type SortField    = "date" | "amount" | "title" | "category";
export type SortDir      = "asc" | "desc";
export type DeleteTarget = { type: "expense" | "project" | "site"; id: string; name: string };

export type ExpenseFormState = {
  project_id:  string;
  title:       string;
  amount:      string;
  category:    string;
  date:        string;
  notes:       string;
  receipt_url: string;
};