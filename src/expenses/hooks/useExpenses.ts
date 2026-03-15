// ─── hooks/useExpenses.ts ─────────────────────────────────────────────────────

import { useState, useCallback } from "react";
import { supabase } from "../lib/supabaseClient";
import type { Site, Project, Expense } from "../types";

export function useExpenses() {
  const [sites,    setSites]    = useState<Site[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState<string | null>(null);
  const [saving,   setSaving]   = useState(false);

  const fetchAll = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const [s, p, e] = await Promise.all([
        supabase.from("sites").select("*").order("name"),
        supabase.from("projects").select("*").order("name"),
        supabase.from("expenses").select("*").order("date", { ascending: false }),
      ]);
      if (s.error) throw s.error;
      if (p.error) throw p.error;
      if (e.error) throw e.error;
      setSites(s.data ?? []);
      setProjects(p.data ?? []);
      setExpenses(e.data ?? []);
    } catch (err: unknown) {
      setError((err as Error).message ?? "Failed to load data");
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Sites ──────────────────────────────────────────────────────────────────
  const addSite = async (name: string) => {
    setSaving(true);
    const { error } = await supabase.from("sites").insert({ name: name.trim() });
    setSaving(false);
    if (error) { alert(error.message); return false; }
    await fetchAll(); return true;
  };

  const deleteSite = async (id: string) => {
    setSaving(true);
    const { error } = await supabase.from("sites").delete().eq("id", id);
    setSaving(false);
    if (error) { alert(error.message); return false; }
    await fetchAll(); return true;
  };

  // ── Projects ───────────────────────────────────────────────────────────────
  const addProject = async (payload: {
    site_id:       string;
    name:          string;
    description?:  string;
    employee_name: string;
    budget:        number;
  }) => {
    setSaving(true);
    const { error } = await supabase.from("projects").insert({
      site_id:       payload.site_id,
      name:          payload.name.trim(),
      description:   payload.description?.trim() || null,
      employee_name: payload.employee_name.trim(),
      budget:        payload.budget,
    });
    setSaving(false);
    if (error) { alert(error.message); return false; }
    await fetchAll(); return true;
  };

  const updateProject = async (id: string, payload: {
    name:          string;
    description?:  string;
    employee_name: string;
    budget:        number;
  }) => {
    setSaving(true);
    const { error } = await supabase.from("projects").update({
      name:          payload.name.trim(),
      description:   payload.description?.trim() || null,
      employee_name: payload.employee_name.trim(),
      budget:        payload.budget,
    }).eq("id", id);
    setSaving(false);
    if (error) { alert(error.message); return false; }
    await fetchAll(); return true;
  };

  const deleteProject = async (id: string) => {
    setSaving(true);
    const { error } = await supabase.from("projects").delete().eq("id", id);
    setSaving(false);
    if (error) { alert(error.message); return false; }
    await fetchAll(); return true;
  };

  // ── Expenses ───────────────────────────────────────────────────────────────
  const saveExpense = async (
    payload: Omit<Expense, "id" | "created_at">,
    editId?: string,
  ) => {
    setSaving(true);
    const row = {
      project_id:  payload.project_id,
      title:       payload.title,
      amount:      payload.amount,
      category:    payload.category,
      date:        payload.date,
      notes:       payload.notes       ?? null,
      receipt_url: payload.receipt_url ?? null,
    };
    const { error } = editId
      ? await supabase.from("expenses").update(row).eq("id", editId)
      : await supabase.from("expenses").insert(row);
    setSaving(false);
    if (error) { alert(`Save failed: ${error.message}`); return false; }
    await fetchAll(); return true;
  };

  const deleteExpense = async (id: string) => {
    setSaving(true);
    const { error } = await supabase.from("expenses").delete().eq("id", id);
    setSaving(false);
    if (error) { alert(error.message); return false; }
    await fetchAll(); return true;
  };

  return {
    sites, projects, expenses,
    loading, error, saving,
    fetchAll,
    addSite, deleteSite,
    addProject, updateProject, deleteProject,
    saveExpense, deleteExpense,
  };
}