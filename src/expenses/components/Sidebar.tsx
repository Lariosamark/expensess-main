// ─── components/Sidebar.tsx ──────────────────────────────────────────────────
import React, { useState } from "react";
import type { Site, Project, Expense, DeleteTarget } from "../types";
import { Icons } from "./Icons";
import { fmt } from "../constants";

type SidebarProps = {
  sites: Site[]; projects: Project[]; expenses: Expense[];
  expandedSites: Set<string>; selectedProjectId: string | null;
  isOpen: boolean;
  onClose: () => void;
  onToggleSite: (id: string) => void;
  onSelectProject: (id: string) => void;
  onAddSite: () => void;
  onAddProject: (siteId: string) => void;
  onEditProject: (proj: Project) => void;
  onAddExpense: () => void;
  onDelete: (t: DeleteTarget) => void;
};

// ── Mini budget bar ───────────────────────────────────────────────────────────
const BudgetBar = ({ spent, budget }: { spent: number; budget: number }) => {
  if (!budget) return null;
  const pct  = Math.min((spent / budget) * 100, 100);
  const over = spent > budget;
  return (
    <div style={{ marginTop: 5 }}>
      <div style={{ height: 3, background: "#dcfce7", borderRadius: 99, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${pct}%`, background: over ? "#dc2626" : pct > 80 ? "#f59e0b" : "#16a34a", transition: "width 0.4s" }} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: 2 }}>
        <span style={{ fontSize: 9.5, color: over ? "#dc2626" : "#6b7280" }}>{over ? "⚠ Over budget" : `${Math.round(pct)}% used`}</span>
        <span style={{ fontSize: 9.5, color: "#9ca3af" }}>{fmt(budget)}</span>
      </div>
    </div>
  );
};

// ── Totals breakdown panel ────────────────────────────────────────────────────
const TotalsPanel = ({ sites, projects, expenses }: { sites: Site[]; projects: Project[]; expenses: Expense[] }) => {
  const grandTotal = expenses.reduce((s, e) => s + Number(e.amount), 0);

  return (
    <div style={T.wrap}>
      {/* Grand total header */}
      <div style={T.grandRow}>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ color: "rgba(255,255,255,0.8)", display: "flex" }}><Icons.TrendUp /></span>
          <span style={T.grandLbl}>Total All Branches</span>
        </div>
        <span style={T.grandAmt}>{fmt(grandTotal)}</span>
      </div>

      {/* Per-branch breakdown */}
      <div style={T.breakdown}>
        {sites.map(site => {
          const siteProjs   = projects.filter(p => p.site_id === site.id);
          const siteTotal   = expenses
            .filter(e => siteProjs.some(p => p.id === e.project_id))
            .reduce((s, e) => s + Number(e.amount), 0);
          const siteBudget  = siteProjs.reduce((s, p) => s + Number(p.budget ?? 0), 0);
          const sitePct     = siteBudget > 0 ? Math.min((siteTotal / siteBudget) * 100, 100) : null;

          return (
            <div key={site.id} style={T.branchBlock}>
              {/* Branch row */}
              <div style={T.branchRow}>
                <div style={{ display: "flex", alignItems: "center", gap: 5, minWidth: 0 }}>
                  <span style={{ color: "#fbbf24", display: "flex", flexShrink: 0 }}><Icons.Folder open /></span>
                  <span style={T.branchName}>{site.name}</span>
                </div>
                <span style={T.branchAmt}>{fmt(siteTotal)}</span>
              </div>

              {/* Branch mini progress (if budgets exist) */}
              {siteBudget > 0 && sitePct !== null && (
                <div style={{ padding: "2px 0 4px 20px" }}>
                  <div style={{ height: 3, background: "rgba(255,255,255,0.15)", borderRadius: 99, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${sitePct}%`, background: siteTotal > siteBudget ? "#fca5a5" : sitePct > 80 ? "#fde68a" : "#86efac", borderRadius: 99 }} />
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginTop: 2 }}>
                    <span style={{ fontSize: 9, color: "rgba(255,255,255,0.5)" }}>{Math.round(sitePct)}% of {fmt(siteBudget)}</span>
                  </div>
                </div>
              )}

              {/* Project rows */}
              {siteProjs.map(proj => {
                const projTotal = expenses
                  .filter(e => e.project_id === proj.id)
                  .reduce((s, e) => s + Number(e.amount), 0);
                const over = proj.budget > 0 && projTotal > proj.budget;

                return (
                  <div key={proj.id} style={T.projRow}>
                    <div style={{ display: "flex", alignItems: "center", gap: 5, minWidth: 0 }}>
                      <span style={{ width: 4, height: 4, borderRadius: "50%", background: "rgba(255,255,255,0.35)", flexShrink: 0 }} />
                      <span style={T.projName}>{proj.name}</span>
                      {over && <span style={T.overDot}>!</span>}
                    </div>
                    <div style={{ textAlign: "right" as const, flexShrink: 0 }}>
                      <span style={{ ...T.projAmt, color: over ? "#fca5a5" : "rgba(255,255,255,0.9)" }}>{fmt(projTotal)}</span>
                      {proj.budget > 0 && (
                        <div style={{ fontSize: 9, color: "rgba(255,255,255,0.4)", marginTop: 1 }}>
                          of {fmt(proj.budget)}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {siteProjs.length === 0 && (
                <div style={{ padding: "2px 0 2px 20px" }}>
                  <span style={{ fontSize: 10, color: "rgba(255,255,255,0.35)" }}>No projects</span>
                </div>
              )}
            </div>
          );
        })}

        {sites.length === 0 && (
          <p style={{ fontSize: 11, color: "rgba(255,255,255,0.4)", margin: "4px 0 0", textAlign: "center" as const }}>
            No branches yet
          </p>
        )}
      </div>
    </div>
  );
};

// ── Totals panel styles ───────────────────────────────────────────────────────
const T: Record<string, React.CSSProperties> = {
  wrap:        { margin: "12px 12px 0", background: "linear-gradient(135deg,#16a34a,#22c55e)", borderRadius: 14, padding: "14px 14px 10px", boxShadow: "0 4px 16px rgba(22,163,74,0.25)" },
  grandRow:    { display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10, paddingBottom: 10, borderBottom: "1px solid rgba(255,255,255,0.2)" },
  grandLbl:    { fontSize: 11, color: "rgba(255,255,255,0.75)", fontWeight: 600, textTransform: "uppercase" as const, letterSpacing: "0.06em" },
  grandAmt:    { fontSize: 20, fontWeight: 800, color: "#fff", fontFamily: "'Inter', sans-serif", letterSpacing: "-0.02em" },
  breakdown:   { display: "flex", flexDirection: "column" as const, gap: 8 },
  branchBlock: { background: "rgba(0,0,0,0.1)", borderRadius: 8, padding: "8px 10px", display: "flex", flexDirection: "column" as const, gap: 2 },
  branchRow:   { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 4 },
  branchName:  { fontSize: 11.5, fontWeight: 700, color: "#fff", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" as const },
  branchAmt:   { fontSize: 12, fontWeight: 800, color: "#fff", fontFamily: "'Inter', sans-serif", flexShrink: 0 },
  projRow:     { display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 6, paddingLeft: 12, paddingTop: 4 },
  projName:    { fontSize: 10.5, color: "rgba(255,255,255,0.75)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" as const, flex: 1 },
  projAmt:     { fontSize: 11, fontWeight: 700, fontFamily: "monospace" },
  overDot:     { fontSize: 8, fontWeight: 800, color: "#fff", background: "#dc2626", borderRadius: "50%", width: 13, height: 13, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },
};

// ── Main Sidebar ──────────────────────────────────────────────────────────────
export const Sidebar = ({
  sites, projects, expenses,
  expandedSites, selectedProjectId,
  isOpen, onClose,
  onToggleSite, onSelectProject,
  onAddSite, onAddProject, onEditProject, onAddExpense, onDelete,
}: SidebarProps) => {
  const [totalsExpanded, setTotalsExpanded] = useState(false);

  return (
    <>
      {isOpen && <div style={S.mobileOverlay} onClick={onClose} />}

      <aside style={{ ...S.sidebar, ...(isOpen ? S.sidebarOpen : {}) }}>

        {/* Brand header */}
        <div style={S.head}>
          <div style={S.logo}>
            <div style={S.logoIcon}><Icons.Receipt /></div>
            <div>
              <div style={S.logoName}>ExpenseTrack</div>
              <div style={S.logoSub}>Project Manager</div>
            </div>
          </div>
        </div>

        {/* Totals breakdown — collapsible */}
        <div>
          <button style={S.totalsToggle} onClick={() => setTotalsExpanded(p => !p)}>
            <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
              <Icons.TrendUp /> Summary
            </span>
            <span style={{ fontSize: 11, color: "#9ca3af" }}>
              {totalsExpanded ? "▲ hide" : "▼ show"}
            </span>
          </button>
          {totalsExpanded && (
            <TotalsPanel sites={sites} projects={projects} expenses={expenses} />
          )}
        </div>

        {/* Primary action */}
        <div style={{ padding: "10px 12px 8px" }}>
          <button style={S.addExpBtn} onClick={() => { onAddExpense(); onClose(); }}>
            <Icons.Plus /> Add Expense
          </button>
        </div>

        {/* Section header */}
        <div style={S.sectionHead}>
          <span style={S.sectionLbl}>Branches</span>
          <button style={S.addSmBtn} onClick={onAddSite} title="Add Branch">
            <Icons.Plus /> Branch
          </button>
        </div>

        {/* Tree */}
        <div style={S.tree}>
          {sites.length === 0 && (
            <div style={S.emptyTree}>
              <Icons.Building />
              <p style={{ margin: "8px 0 0", fontSize: 13, color: "#6b7280" }}>No branches yet.</p>
              <button style={S.emptyAddBtn} onClick={onAddSite}>+ Add Branch</button>
            </div>
          )}

          {sites.map(site => {
            const siteProjs = projects.filter(p => p.site_id === site.id);
            const siteTotal = expenses
              .filter(e => siteProjs.some(p => p.id === e.project_id))
              .reduce((s, e) => s + Number(e.amount), 0);
            const open = expandedSites.has(site.id);

            return (
              <div key={site.id} style={{ marginBottom: 2 }}>
                {/* Site row */}
                <div style={S.siteRow} onClick={() => onToggleSite(site.id)}>
                  <div style={S.rowL}>
                    <span style={{ color: open ? "#16a34a" : "#9ca3af", display: "flex" }}>
                      {open ? <Icons.ChevronD /> : <Icons.ChevronR />}
                    </span>
                    <span style={{ color: "#f59e0b", display: "flex" }}><Icons.Folder open={open} /></span>
                    <span style={S.siteName}>{site.name}</span>
                  </div>
                  <div style={S.rowR}>
                    <span style={S.siteAmt}>{fmt(siteTotal)}</span>
                    <button style={S.tinyBtn} title="Add Project"
                      onClick={e => { e.stopPropagation(); onAddProject(site.id); }}>
                      <Icons.Plus />
                    </button>
                    <button style={{ ...S.tinyBtn, color: "#fca5a5" }} title="Delete Branch"
                      onClick={e => { e.stopPropagation(); onDelete({ type: "site", id: site.id, name: site.name }); }}>
                      <Icons.Trash />
                    </button>
                  </div>
                </div>

                {/* Project rows */}
                {open && (
                  <div style={S.projList}>
                    {siteProjs.length === 0 && (
                      <p style={S.emptyProj}>
                        No projects —{" "}
                        <button style={S.inlineBtn} onClick={() => onAddProject(site.id)}>add one</button>
                      </p>
                    )}
                    {siteProjs.map(proj => {
                      const spent  = expenses
                        .filter(e => e.project_id === proj.id)
                        .reduce((s, e) => s + Number(e.amount), 0);
                      const active = selectedProjectId === proj.id;
                      const over   = proj.budget > 0 && spent > proj.budget;

                      return (
                        <div key={proj.id}
                          style={{ ...S.projRow, ...(active ? S.projActive : {}) }}
                          onClick={() => { onSelectProject(proj.id); onClose(); }}
                        >
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 4 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
                                <span style={{ color: active ? "#16a34a" : "#9ca3af", display: "flex", flexShrink: 0 }}>
                                  <Icons.Project />
                                </span>
                                <div style={{ minWidth: 0 }}>
                                  <div style={{ ...S.projName, color: active ? "#14532d" : "#374151" }}>
                                    {proj.name}
                                  </div>
                                  {proj.employee_name && (
                                    <div style={S.projEmp}>👤 {proj.employee_name}</div>
                                  )}
                                </div>
                              </div>
                              <div style={{ display: "flex", alignItems: "center", gap: 3, flexShrink: 0 }}>
                                {over && <span style={S.overDot}>!</span>}
                                <span style={{ ...S.siteAmt, color: active ? "#16a34a" : "#9ca3af" }}>
                                  {fmt(spent)}
                                </span>
                                <button style={{ ...S.tinyBtn, color: "#86efac" }} title="Edit Project"
                                  onClick={e => { e.stopPropagation(); onEditProject(proj); }}>
                                  <Icons.Edit />
                                </button>
                                <button style={{ ...S.tinyBtn, color: "#fca5a5" }} title="Delete Project"
                                  onClick={e => { e.stopPropagation(); onDelete({ type: "project", id: proj.id, name: proj.name }); }}>
                                  <Icons.Trash />
                                </button>
                              </div>
                            </div>
                            <BudgetBar spent={spent} budget={proj.budget} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </aside>
    </>
  );
};

const S: Record<string, React.CSSProperties> = {
  mobileOverlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 99 },
  sidebar:       { width: 280, minWidth: 280, height: "100vh", background: "#fff", borderRight: "1px solid #dcfce7", display: "flex", flexDirection: "column", overflow: "hidden", flexShrink: 0 },
  sidebarOpen:   {},
  head:          { padding: "14px 14px 12px", borderBottom: "1px solid #dcfce7", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 },
  logo:          { display: "flex", alignItems: "center", gap: 10 },
  logoIcon:      { width: 34, height: 34, background: "linear-gradient(135deg,#16a34a,#22c55e)", borderRadius: 9, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", flexShrink: 0 },
  logoName:      { fontSize: 14, fontWeight: 700, color: "#14532d" },
  logoSub:       { fontSize: 10, color: "#6b7280", marginTop: 1 },
  totalsToggle:  { width: "100%", background: "none", border: "none", borderBottom: "1px solid #f0fdf4", padding: "8px 14px", display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", color: "#16a34a", fontSize: 12, fontWeight: 600 },
  addExpBtn:     { width: "100%", background: "#16a34a", border: "none", color: "#fff", fontWeight: 700, fontSize: 13, padding: "9px", borderRadius: 10, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, boxShadow: "0 2px 8px rgba(22,163,74,0.3)" },
  sectionHead:   { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "6px 14px 4px", flexShrink: 0 },
  sectionLbl:    { fontSize: 10, fontWeight: 700, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.08em" },
  addSmBtn:      { display: "flex", alignItems: "center", gap: 4, background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#16a34a", fontSize: 11, fontWeight: 600, padding: "4px 10px", borderRadius: 6, cursor: "pointer" },
  tree:          { flex: 1, overflowY: "auto", padding: "0 8px 16px" },
  emptyTree:     { display: "flex", flexDirection: "column", alignItems: "center", padding: "28px 16px", color: "#9ca3af" },
  emptyAddBtn:   { marginTop: 10, background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#16a34a", fontSize: 12, fontWeight: 600, padding: "6px 14px", borderRadius: 8, cursor: "pointer" },
  siteRow:       { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "7px 8px", borderRadius: 8, cursor: "pointer", gap: 4 },
  rowL:          { display: "flex", alignItems: "center", gap: 6, flex: 1, minWidth: 0 },
  rowR:          { display: "flex", alignItems: "center", gap: 2, flexShrink: 0 },
  siteName:      { fontSize: 13, fontWeight: 600, color: "#1f2937", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  siteAmt:       { fontSize: 10.5, color: "#9ca3af", fontFamily: "monospace", marginRight: 2 },
  tinyBtn:       { background: "none", border: "none", color: "#d1d5db", cursor: "pointer", padding: "2px 3px", borderRadius: 5, display: "flex", alignItems: "center" },
  projList:      { marginLeft: 12, paddingLeft: 10, borderLeft: "2px solid #dcfce7", marginBottom: 2 },
  projRow:       { padding: "6px 8px", borderRadius: 8, cursor: "pointer", marginBottom: 1 },
  projActive:    { background: "#f0fdf4" },
  projName:      { fontSize: 12.5, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  projEmp:       { fontSize: 11, color: "#16a34a", marginTop: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  overDot:       { fontSize: 9, fontWeight: 800, color: "#fff", background: "#dc2626", borderRadius: "50%", width: 14, height: 14, display: "flex", alignItems: "center", justifyContent: "center" },
  emptyProj:     { fontSize: 11, color: "#9ca3af", padding: "4px 8px", margin: 0 },
  inlineBtn:     { background: "none", border: "none", color: "#16a34a", fontWeight: 600, fontSize: 11, cursor: "pointer", padding: 0 },
};