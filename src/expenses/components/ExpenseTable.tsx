// ─── components/ExpenseTable.tsx ─────────────────────────────────────────────
import React, { useState } from "react";
import * as XLSX from "xlsx";
import type { Expense, SortField, SortDir, DeleteTarget } from "../types";
import { Icons } from "./Icons";
import { fmt, fmtDate } from "../constants";

type ExpenseTableProps = {
  expenses: Expense[];
  totalAll: number; totalFiltered: number; allCount: number; budget: number;
  search: string; categoryFilter: string; sortField: SortField; sortDir: SortDir;
  categoryTotals: [string, number][];
  dateFrom: string; dateTo: string;
  projectName: string; siteName: string; projectEmployee: string; projectDesc?: string;
  onSearch: (v: string) => void; onCategoryFilter: (c: string) => void;
  onSort: (f: SortField) => void; onDateFrom: (v: string) => void;
  onDateTo: (v: string) => void; onClearDates: () => void;
  onEdit: (e: Expense) => void; onDelete: (t: DeleteTarget) => void; onAdd: () => void;
};

const CAT: Record<string, { bg: string; text: string; dot: string }> = {
  "Materials":      { bg: "#fef9c3", text: "#854d0e", dot: "#ca8a04" },
  "Labor":          { bg: "#dbeafe", text: "#1e40af", dot: "#3b82f6" },
  "Equipment":      { bg: "#dcfce7", text: "#14532d", dot: "#16a34a" },
  "Transportation": { bg: "#ede9fe", text: "#4c1d95", dot: "#7c3aed" },
  "Subcontractor":  { bg: "#fce7f3", text: "#831843", dot: "#db2777" },
  "Permits & Fees": { bg: "#ffedd5", text: "#7c2d12", dot: "#ea580c" },
  "Utilities":      { bg: "#e0f2fe", text: "#0c4a6e", dot: "#0284c7" },
  "Office":         { bg: "#f0fdf4", text: "#14532d", dot: "#16a34a" },
  "Other":          { bg: "#f3f4f6", text: "#374151", dot: "#6b7280" },
};
const getCat   = (c: string) => CAT[c] ?? CAT["Other"];
const hasDates = (f: string, t: string) => !!f || !!t;

// ── Export to Excel ───────────────────────────────────────────────────────────
const exportToExcel = (
  expenses: Expense[],
  projectName: string,
  siteName: string,
  budget: number,
  totalAll: number,
) => {
  const wb = XLSX.utils.book_new();

  const rows = expenses.map(e => ({
    "Date":         e.date,
    "Title":        e.title,
    "Category":     e.category,
    "Amount (PHP)": Number(e.amount),
    "Notes":        e.notes ?? "",
    "Receipt":      e.receipt_url ? "Attached" : "None",
  }));
  rows.push({} as typeof rows[0]);
  rows.push({ "Date": "", "Title": "TOTAL", "Category": "", "Amount (PHP)": totalAll, "Notes": "", "Receipt": "" });

  const ws = XLSX.utils.json_to_sheet(rows);
  ws["!cols"] = [{ wch: 14 }, { wch: 30 }, { wch: 18 }, { wch: 15 }, { wch: 35 }, { wch: 10 }];
  XLSX.utils.book_append_sheet(wb, ws, "Expenses");

  const summary = [
    ["ExpenseTrack — Project Report"],
    [],
    ["Branch",       siteName],
    ["Project",      projectName],
    ["Budget",       budget > 0 ? budget : "No budget set"],
    ["Total Spent",  totalAll],
    ["Remaining",    budget > 0 ? budget - totalAll : "N/A"],
    [],
    ["Generated on", new Date().toLocaleString("en-PH")],
  ];
  const ws2 = XLSX.utils.aoa_to_sheet(summary);
  ws2["!cols"] = [{ wch: 16 }, { wch: 28 }];
  XLSX.utils.book_append_sheet(wb, ws2, "Summary");

  const filename = `${siteName}_${projectName}_${new Date().toISOString().split("T")[0]}`
    .replace(/[^a-zA-Z0-9_-]/g, "_") + ".xlsx";
  XLSX.writeFile(wb, filename);
};


// ── Budget progress bar ───────────────────────────────────────────────────────
const BudgetBar = ({ spent, budget }: { spent: number; budget: number }) => {
  if (!budget) return null;
  const pct       = Math.min((spent / budget) * 100, 100);
  const over      = spent > budget;
  const remaining = budget - spent;
  const color     = over ? "#dc2626" : pct > 80 ? "#f59e0b" : "#16a34a";
  return (
    <div style={{ background: "#f0fdf4", border: "1px solid #dcfce7", borderRadius: 10, padding: "12px 16px", marginBottom: 4 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: "#374151", textTransform: "uppercase", letterSpacing: "0.05em" }}>Budget</span>
          <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 99, background: over ? "#fef2f2" : pct > 80 ? "#fefce8" : "#dcfce7", color }}>{Math.round(pct)}%</span>
        </div>
        <span style={{ fontSize: 12, color: over ? "#dc2626" : "#16a34a", fontWeight: 600 }}>
          {over ? `⚠ Over by ${fmt(Math.abs(remaining))}` : `✓ ${fmt(remaining)} remaining`}
        </span>
      </div>
      <div style={{ height: 6, background: "#dcfce7", borderRadius: 99, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: 99, transition: "width 0.5s" }} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 5, fontSize: 11, color: "#6b7280" }}>
        <span>Spent: <strong style={{ color: over ? "#dc2626" : "#14532d" }}>{fmt(spent)}</strong></span>
        <span>Budget: <strong>{fmt(budget)}</strong></span>
      </div>
    </div>
  );
};

// ── Receipt viewer modal ──────────────────────────────────────────────────────
const ReceiptModal = ({ expense, onClose }: { expense: Expense; onClose: () => void }) => {
  const c = getCat(expense.category);
  return (
    <div style={R.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
      <div style={R.box}>
        {/* Header */}
        <div style={R.head}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, color: "#14532d" }}>{expense.title}</div>
            <div style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}>{fmtDate(expense.date)}</div>
          </div>
          <button style={R.closeBtn} onClick={onClose}>✕</button>
        </div>

        {/* Info pills */}
        <div style={R.pills}>
          <span style={{ ...R.pill, background: c.bg, color: c.text }}>
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: c.dot, display: "inline-block", marginRight: 5 }} />
            {expense.category}
          </span>
          <span style={{ ...R.pill, background: "#dcfce7", color: "#14532d", fontFamily: "monospace", fontWeight: 700 }}>
            {fmt(expense.amount)}
          </span>
        </div>

        {/* Notes */}
        {expense.notes && (
          <div style={R.notes}>
            <span style={R.notesLabel}>Notes</span>
            <p style={R.notesTxt}>{expense.notes}</p>
          </div>
        )}

        {/* Receipt image or empty state */}
        <div style={R.receiptSection}>
          <span style={R.receiptLabel}>Receipt</span>
          {expense.receipt_url ? (
            <div style={R.imgWrap}>
              <img src={expense.receipt_url} alt="Receipt" style={R.img} />
              <a href={expense.receipt_url} target="_blank" rel="noreferrer" style={R.viewFull}>
                View Full Size ↗
              </a>
            </div>
          ) : (
            <div style={R.noReceipt}>
              <div style={R.noReceiptIcon}>🧾</div>
              <p style={{ color: "#6b7280", fontSize: 13, margin: "8px 0 0", fontWeight: 500 }}>No receipt attached</p>
              <p style={{ color: "#9ca3af", fontSize: 11.5, margin: "4px 0 0" }}>Edit this expense to add a photo</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const R: Record<string, React.CSSProperties> = {
  overlay:      { position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16, backdropFilter: "blur(3px)" },
  box:          { background: "#fff", borderRadius: 16, width: "100%", maxWidth: 460, boxShadow: "0 24px 60px rgba(0,0,0,0.2)", overflow: "hidden" },
  head:         { display: "flex", alignItems: "flex-start", justifyContent: "space-between", padding: "18px 18px 12px", borderBottom: "1px solid #dcfce7" },
  closeBtn:     { background: "#f0fdf4", border: "none", borderRadius: 8, width: 30, height: 30, cursor: "pointer", color: "#16a34a", fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  pills:        { display: "flex", gap: 8, padding: "12px 18px 0", flexWrap: "wrap" },
  pill:         { display: "inline-flex", alignItems: "center", padding: "4px 10px", borderRadius: 99, fontSize: 12, fontWeight: 600 },
  notes:        { margin: "12px 18px 0", background: "#f9fafb", borderRadius: 8, padding: "10px 12px" },
  notesLabel:   { fontSize: 10.5, fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.06em" },
  notesTxt:     { fontSize: 13, color: "#374151", margin: "4px 0 0", lineHeight: 1.5 },
  receiptSection:{ padding: "12px 18px 18px" },
  receiptLabel: { fontSize: 10.5, fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.06em", display: "block", marginBottom: 8 },
  imgWrap:      { position: "relative", borderRadius: 10, overflow: "hidden", border: "1px solid #dcfce7" },
  img:          { width: "100%", maxHeight: 300, objectFit: "contain" as const, display: "block", background: "#f9fafb" },
  viewFull:     { display: "block", textAlign: "center" as const, padding: "8px", background: "#f0fdf4", color: "#16a34a", fontSize: 12, fontWeight: 600, textDecoration: "none", borderTop: "1px solid #dcfce7" },
  noReceipt:    { display: "flex", flexDirection: "column" as const, alignItems: "center", padding: "28px 16px", background: "#f9fafb", borderRadius: 10, border: "1.5px dashed #d1d5db" },
  noReceiptIcon:{ fontSize: 36, opacity: 0.4 },
};

// ── Main component ────────────────────────────────────────────────────────────
export const ExpenseTable = ({
  expenses, totalAll, totalFiltered, allCount, budget,
  search, categoryFilter, sortField, sortDir,
  categoryTotals, dateFrom, dateTo,
  projectName, siteName, projectEmployee, projectDesc,
  onSearch, onCategoryFilter, onSort, onDateFrom, onDateTo, onClearDates,
  onEdit, onDelete, onAdd,
}: ExpenseTableProps) => {
  const [viewingExpense, setViewingExpense] = useState<Expense | null>(null);

  return (
    <>
      {/* Receipt viewer modal */}
      {viewingExpense && (
        <ReceiptModal expense={viewingExpense} onClose={() => setViewingExpense(null)} />
      )}

      {/* ── Page header ── */}
      <div style={S.header}>
        <div>
          <div style={S.breadcrumb}>
            <span style={S.breadSite}><Icons.Globe /> {siteName}</span>
            <span style={{ color: "#d1d5db", margin: "0 6px" }}>/</span>
            <span style={S.breadProj}>{projectName}</span>
          </div>
          {projectEmployee && (
            <div style={S.empRow}>
              <div style={S.empAva}>{projectEmployee.charAt(0).toUpperCase()}</div>
              <span style={S.empName}>{projectEmployee}</span>
              <span style={S.empBadge}>In Charge</span>
            </div>
          )}
          {projectDesc && <p style={{ fontSize: 12, color: "#6b7280", margin: "4px 0 0" }}>{projectDesc}</p>}
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center", flexShrink: 0 }}>
        <button style={S.exportBtn}
          onClick={() => exportToExcel(expenses, projectName, siteName, budget, totalAll)}
          title="Export to Excel">
          📊 Export Excel
        </button>
        <button style={S.addBtn} onClick={onAdd}><Icons.Plus /> Add Expense</button>
      </div>
      </div>

      {/* ── Budget bar ── */}
      <div style={{ padding: "12px 20px 0" }}>
        <BudgetBar spent={totalAll} budget={budget} />
      </div>

      {/* ── Stats ── */}
      <div style={S.statsRow}>
        {[
          { label: "Total Spent",  value: fmt(totalAll),      color: "#16a34a" },
          { label: "Records",      value: String(allCount),   color: "#0284c7" },
          { label: "Filtered",     value: fmt(totalFiltered), color: "#7c3aed" },
          { label: "Top Category", value: categoryTotals[0]?.[0] ?? "—", color: "#ea580c", sm: true },
        ].map(({ label, value, color, sm }) => (
          <div key={label} style={{ ...S.statCard, borderTop: `3px solid ${color}` }}>
            <span style={S.statLbl}>{label}</span>
            <span style={{ ...S.statVal, color, ...(sm ? { fontSize: 13 } : {}) }}>{value}</span>
          </div>
        ))}
      </div>

      {/* ── Search + Date ── */}
      <div style={S.filterBar}>
        <div style={S.searchWrap}>
          <span style={S.searchIco}><Icons.Search /></span>
          <input style={S.searchInput} placeholder="Search expenses…"
            value={search} onChange={e => onSearch(e.target.value)} />
          {search && <button style={S.clearX} onClick={() => onSearch("")}>✕</button>}
        </div>
        <div style={S.dateWrap}>
          <input type="date" style={S.dateInput} value={dateFrom} onChange={e => onDateFrom(e.target.value)} />
          <span style={{ color: "#9ca3af", fontSize: 12 }}>→</span>
          <input type="date" style={S.dateInput} value={dateTo} onChange={e => onDateTo(e.target.value)} />
          {hasDates(dateFrom, dateTo) && <button style={S.clearDateBtn} onClick={onClearDates}>✕</button>}
        </div>
      </div>

      {/* ── Category chips ── */}
      {categoryTotals.length > 0 && (
        <div style={S.chipsWrap}>
          {categoryTotals.map(([cat, amt]) => {
            const c = getCat(cat);
            const on = categoryFilter === cat;
            return (
              <button key={cat} onClick={() => onCategoryFilter(on ? "All" : cat)}
                style={{ ...S.chip, background: on ? c.bg : "#f9fafb", color: on ? c.text : "#6b7280", border: `1.5px solid ${on ? c.dot : "#e5e7eb"}` }}>
                <span style={{ width: 6, height: 6, borderRadius: "50%", background: c.dot, flexShrink: 0, display: "inline-block" }} />
                {cat} <strong>{fmt(amt)}</strong>
              </button>
            );
          })}
          {categoryFilter !== "All" && (
            <button style={S.clearChip} onClick={() => onCategoryFilter("All")}>✕ Clear</button>
          )}
        </div>
      )}

      {/* ── Sort ── */}
      <div style={S.sortBar}>
        <span style={{ fontSize: 11, color: "#9ca3af", display: "flex", alignItems: "center", gap: 4 }}><Icons.Sort /> Sort:</span>
        {(["date", "amount", "title", "category"] as SortField[]).map(f => (
          <button key={f} style={{ ...S.sortBtn, ...(sortField === f ? S.sortOn : {}) }} onClick={() => onSort(f)}>
            {f.charAt(0).toUpperCase() + f.slice(1)}{sortField === f && (sortDir === "asc" ? " ↑" : " ↓")}
          </button>
        ))}
        <span style={{ marginLeft: "auto", fontSize: 11, color: "#9ca3af", fontStyle: "italic" }}>
          Click any row to view receipt
        </span>
      </div>

      {/* ── Table ── */}
      <div style={S.tableWrap}>
        {expenses.length === 0 ? (
          <div style={S.empty}>
            <div style={S.emptyIco}><Icons.Receipt /></div>
            <p style={{ color: "#6b7280", fontSize: 14, marginTop: 10 }}>
              {search || categoryFilter !== "All" || hasDates(dateFrom, dateTo)
                ? "No expenses match your filters." : "No expenses yet. Click 'Add Expense' to begin."}
            </p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <table style={S.table}>
              <thead>
                <tr>
                  <th style={{ ...S.th, width: 110 }}>Date</th>
                  <th style={S.th}>Title</th>
                  <th style={{ ...S.th, width: 200 }}>Notes</th>
                  <th style={{ ...S.th, width: 140 }}>Category</th>
                  <th style={{ ...S.th, width: 130, textAlign: "right" }}>Amount</th>
                  <th style={{ ...S.th, width: 90, textAlign: "center" }}>Receipt</th>
                  <th style={{ ...S.th, textAlign: "center", width: 80 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {expenses.map((exp, i) => {
                  const c = getCat(exp.category);
                  return (
                    <tr key={exp.id}
                      style={{ ...S.tr, ...(i % 2 ? { background: "#fafafa" } : {}), cursor: "pointer" }}
                      onClick={() => setViewingExpense(exp)}
                    >
                      <td style={S.td}><span style={S.dateTxt}>{fmtDate(exp.date)}</span></td>
                      <td style={S.td}>
                        <div style={{ fontWeight: 600, color: "#111827", fontSize: 13.5 }}>{exp.title}</div>
                      </td>
                      <td style={S.td}>
                        {exp.notes
                          ? <span style={S.noteTxt}>{exp.notes}</span>
                          : <span style={{ color: "#d1d5db", fontSize: 12 }}>—</span>}
                      </td>
                      <td style={S.td}>
                        <span style={{ ...S.badge, background: c.bg, color: c.text }}>
                          <span style={{ width: 6, height: 6, borderRadius: "50%", background: c.dot, display: "inline-block", marginRight: 5 }} />
                          {exp.category}
                        </span>
                      </td>
                      <td style={{ ...S.td, textAlign: "right" }}>
                        <span style={{ fontWeight: 700, color: "#111827", fontFamily: "monospace", fontSize: 14 }}>{fmt(exp.amount)}</span>
                      </td>
                      <td style={{ ...S.td, textAlign: "center" }}>
                        {exp.receipt_url
                          ? <span style={S.receiptBadge}>📎 View</span>
                          : <span style={S.noReceiptBadge}>—</span>}
                      </td>
                      <td style={{ ...S.td, textAlign: "center" }}
                        onClick={e => e.stopPropagation()} /* prevent row click on action buttons */>
                        <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
                          <button style={S.editBtn} onClick={() => onEdit(exp)}><Icons.Edit /></button>
                          <button style={S.delBtn} onClick={() => onDelete({ type: "expense", id: exp.id, name: exp.title })}><Icons.Trash /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr style={{ background: "#f9fafb", borderTop: "2px solid #dcfce7" }}>
                  <td colSpan={4} style={{ ...S.td, color: "#9ca3af", fontSize: 11 }}>
                    {expenses.length} record{expenses.length !== 1 ? "s" : ""}{(search || categoryFilter !== "All" || hasDates(dateFrom, dateTo)) && ` (filtered from ${allCount})`}
                  </td>
                  <td style={{ ...S.td, textAlign: "right" }}>
                    <span style={{ fontSize: 11, color: "#6b7280", fontWeight: 600, marginRight: 8, textTransform: "uppercase" }}>Total</span>
                    <span style={{ fontSize: 16, fontWeight: 800, color: "#16a34a" }}>{fmt(totalFiltered)}</span>
                  </td>
                  <td colSpan={2} style={S.td} />
                </tr>
              </tfoot>
            </table>

            {/* Mobile cards */}
            <div style={S.mobileCards}>
              {expenses.map(exp => {
                const c = getCat(exp.category);
                return (
                  <div key={exp.id} style={S.mobileCard} onClick={() => setViewingExpense(exp)}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <div>
                        <div style={{ fontWeight: 600, color: "#111827", fontSize: 14 }}>{exp.title}</div>
                        <div style={{ fontSize: 11.5, color: "#9ca3af", marginTop: 2 }}>{fmtDate(exp.date)}</div>
                      </div>
                      <span style={{ fontWeight: 700, color: "#16a34a", fontSize: 15, fontFamily: "monospace" }}>{fmt(exp.amount)}</span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 10 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ ...S.badge, background: c.bg, color: c.text }}>
                          <span style={{ width: 6, height: 6, borderRadius: "50%", background: c.dot, display: "inline-block", marginRight: 5 }} />
                          {exp.category}
                        </span>
                        {exp.receipt_url
                          ? <span style={S.receiptBadge}>📎 Receipt</span>
                          : <span style={S.noReceiptBadge}>No receipt</span>}
                      </div>
                      <div style={{ display: "flex", gap: 6 }} onClick={e => e.stopPropagation()}>
                        <button style={S.editBtn} onClick={() => onEdit(exp)}><Icons.Edit /></button>
                        <button style={S.delBtn} onClick={() => onDelete({ type: "expense", id: exp.id, name: exp.title })}><Icons.Trash /></button>
                      </div>
                    </div>
                    {exp.notes && <p style={{ fontSize: 11.5, color: "#9ca3af", margin: "8px 0 0" }}>{exp.notes}</p>}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </>
  );
};

const S: Record<string, React.CSSProperties> = {
  header:        { padding: "16px 20px 12px", borderBottom: "1px solid #dcfce7", display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: 10, background: "#fff" },
  breadcrumb:    { display: "flex", alignItems: "center", fontSize: 13 },
  breadSite:     { color: "#9ca3af", display: "flex", alignItems: "center", gap: 5, fontWeight: 500 },
  breadProj:     { fontSize: 18, fontWeight: 800, color: "#14532d", fontFamily: "'Inter', sans-serif" },
  empRow:        { display: "flex", alignItems: "center", gap: 8, marginTop: 6 },
  empAva:        { width: 26, height: 26, borderRadius: "50%", background: "linear-gradient(135deg,#16a34a,#22c55e)", color: "#fff", fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" },
  empName:       { fontSize: 13.5, fontWeight: 700, color: "#111827" },
  empBadge:      { fontSize: 11, color: "#16a34a", background: "#dcfce7", borderRadius: 6, padding: "2px 8px", fontWeight: 600 },
  exportBtn:     { background: "#fff", border: "1.5px solid #16a34a", color: "#16a34a", fontWeight: 700, fontSize: 13, padding: "8px 16px", borderRadius: 10, cursor: "pointer", display: "flex", alignItems: "center", gap: 6, whiteSpace: "nowrap" as const },
  addBtn:        { background: "#16a34a", border: "none", color: "#fff", fontWeight: 700, fontSize: 13, padding: "9px 18px", borderRadius: 10, cursor: "pointer", display: "flex", alignItems: "center", gap: 6, boxShadow: "0 2px 8px rgba(22,163,74,0.3)", whiteSpace: "nowrap" },
  statsRow:      { display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 10, padding: "12px 20px", background: "#f9fafb", borderBottom: "1px solid #e5e7eb" },
  statCard:      { background: "#fff", borderRadius: 10, padding: "12px 14px", boxShadow: "0 1px 3px rgba(0,0,0,0.06)", display: "flex", flexDirection: "column", gap: 4 },
  statLbl:       { fontSize: 10.5, color: "#9ca3af", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em" },
  statVal:       { fontSize: 19, fontWeight: 800, fontFamily: "'Inter', sans-serif" },
  filterBar:     { padding: "10px 20px", background: "#fff", borderBottom: "1px solid #f3f4f6", display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" },
  searchWrap:    { flex: 1, minWidth: 180, position: "relative", display: "flex", alignItems: "center" },
  searchIco:     { position: "absolute", left: 10, color: "#9ca3af", pointerEvents: "none", display: "flex" },
  searchInput:   { width: "100%", background: "#f9fafb", border: "1.5px solid #e5e7eb", borderRadius: 8, color: "#111827", padding: "8px 32px", fontSize: 13.5, outline: "none" },
  clearX:        { position: "absolute", right: 8, background: "none", border: "none", color: "#9ca3af", cursor: "pointer", fontSize: 13, padding: "2px 4px" },
  dateWrap:      { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" },
  dateInput:     { background: "#f9fafb", border: "1.5px solid #e5e7eb", borderRadius: 8, color: "#111827", padding: "7px 10px", fontSize: 12.5, outline: "none" },
  clearDateBtn:  { background: "#fef2f2", border: "1px solid #fecaca", color: "#dc2626", fontSize: 11, fontWeight: 700, padding: "5px 10px", borderRadius: 7, cursor: "pointer" },
  chipsWrap:     { padding: "8px 20px", display: "flex", flexWrap: "wrap", gap: 6, borderBottom: "1px solid #f3f4f6", background: "#fff" },
  chip:          { display: "inline-flex", alignItems: "center", gap: 5, padding: "4px 10px", borderRadius: 99, fontSize: 11.5, fontWeight: 500, cursor: "pointer" },
  clearChip:     { background: "#fef2f2", border: "1px solid #fecaca", color: "#dc2626", fontSize: 11, fontWeight: 600, padding: "4px 10px", borderRadius: 99, cursor: "pointer" },
  sortBar:       { padding: "8px 20px", display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", background: "#fff", borderBottom: "1px solid #f3f4f6" },
  sortBtn:       { background: "#f9fafb", border: "1px solid #e5e7eb", color: "#6b7280", fontSize: 12, padding: "5px 10px", borderRadius: 7, cursor: "pointer", fontWeight: 500 },
  sortOn:        { background: "#dcfce7", borderColor: "#86efac", color: "#14532d", fontWeight: 700 },
  tableWrap:     { flex: 1, overflowY: "auto", background: "#fff" },
  empty:         { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "60px 20px" },
  emptyIco:      { width: 48, height: 48, background: "#f0fdf4", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", color: "#16a34a" },
  table:         { width: "100%", borderCollapse: "collapse" },
  th:            { padding: "10px 16px", textAlign: "left" as const, background: "#f9fafb", color: "#9ca3af", fontSize: 10.5, fontWeight: 700, textTransform: "uppercase" as const, letterSpacing: "0.07em", borderBottom: "2px solid #e5e7eb", position: "sticky" as const, top: 0, whiteSpace: "nowrap" as const },
  tr:            { borderBottom: "1px solid #f3f4f6" },
  td:            { padding: "12px 16px", verticalAlign: "middle" as const },
  dateTxt:       { color: "#6b7280", fontFamily: "monospace", fontSize: 12.5, whiteSpace: "nowrap" as const },
  noteTxt:       { fontSize: 12.5, color: "#6b7280", lineHeight: 1.4 },
  badge:         { display: "inline-flex", alignItems: "center", padding: "3px 9px", borderRadius: 99, fontSize: 11.5, fontWeight: 600, whiteSpace: "nowrap" as const },
  receiptBadge:  { display: "inline-flex", alignItems: "center", gap: 3, fontSize: 11.5, fontWeight: 600, color: "#16a34a", background: "#dcfce7", padding: "3px 8px", borderRadius: 99 },
  noReceiptBadge:{ fontSize: 11.5, color: "#d1d5db" },
  editBtn:       { background: "#dcfce7", border: "none", color: "#16a34a", width: 30, height: 30, borderRadius: 7, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" },
  delBtn:        { background: "#fef2f2", border: "none", color: "#dc2626", width: 30, height: 30, borderRadius: 7, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" },
  mobileCards:   { display: "none", flexDirection: "column" as const, gap: 10, padding: 14 },
  mobileCard:    { background: "#fff", border: "1px solid #e5e7eb", borderRadius: 12, padding: 14, boxShadow: "0 1px 3px rgba(0,0,0,0.06)", cursor: "pointer" },
};