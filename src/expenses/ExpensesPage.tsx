// ─── ExpensesPage.tsx ─────────────────────────────────────────────────────────
import React, { useState, useEffect, useMemo } from "react";
import { useExpenses } from "./hooks/useExpenses";
import { Sidebar } from "./components/Sidebar";
import { ExpenseTable } from "./components/ExpenseTable";
import { AddSiteModal, AddProjectModal, ExpenseModal, DeleteModal } from "./components/ExpenseModals";
import { DEFAULT_EXPENSE_FORM } from "./constants";
import type { Expense, SortField, SortDir, DeleteTarget, ExpenseFormState } from "./types";

const FONTS = `@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');`;

const ExpensesPage: React.FC = () => {
  const db = useExpenses();

  // ── UI ────────────────────────────────────────────────────────────────────
  const [sidebarOpen,    setSidebarOpen]    = useState(false);
  const [expandedSites,  setExpandedSites]  = useState<Set<string>>(new Set());
  const [selectedProject,setSelectedProject]= useState<string | null>(null);
  const [search,         setSearch]         = useState("");
  const [sortField,      setSortField]      = useState<SortField>("date");
  const [sortDir,        setSortDir]        = useState<SortDir>("desc");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [dateFrom,       setDateFrom]       = useState("");
  const [dateTo,         setDateTo]         = useState("");

  // ── Modals ────────────────────────────────────────────────────────────────
  const [showSite,     setShowSite]     = useState(false);
  const [showProject,  setShowProject]  = useState(false);
  const [showExpense,  setShowExpense]  = useState(false);
  const [editExpense,  setEditExpense]  = useState<Expense | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  const [siteName,    setSiteName]    = useState("");
  const [projectForm, setProjectForm] = useState({ siteId: "", name: "", description: "", employeeName: "", budget: "" });
  const [expenseForm, setExpenseForm] = useState<ExpenseFormState>(DEFAULT_EXPENSE_FORM);

  // ── Bootstrap ─────────────────────────────────────────────────────────────
  useEffect(() => { db.fetchAll(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (db.sites.length > 0 && expandedSites.size === 0) {
      const first     = db.sites[0];
      const firstProj = db.projects.find(p => p.site_id === first.id);
      setExpandedSites(new Set([first.id]));
      setSelectedProject(firstProj?.id ?? null);
    }
  }, [db.sites, db.projects]);

  useEffect(() => {
    if (selectedProject && db.projects.length > 0 && !db.projects.find(p => p.id === selectedProject)) {
      setSelectedProject(null);
    }
  }, [db.projects, selectedProject]);

  // ── Derived ───────────────────────────────────────────────────────────────
  const activeProject    = db.projects.find(p => p.id === selectedProject);
  const activeSite       = db.sites.find(s => s.id === activeProject?.site_id);
  const projectExpenses  = db.expenses.filter(e => e.project_id === selectedProject);

  const filtered = useMemo(() => {
    let list = projectExpenses;
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(e => e.title.toLowerCase().includes(q) || e.category.toLowerCase().includes(q) || (e.notes ?? "").toLowerCase().includes(q));
    }
    if (categoryFilter !== "All") list = list.filter(e => e.category === categoryFilter);
    if (dateFrom) list = list.filter(e => e.date >= dateFrom);
    if (dateTo)   list = list.filter(e => e.date <= dateTo);
    return [...list].sort((a, b) => {
      const cmp = sortField === "amount" ? a.amount - b.amount : ((a[sortField] as string) ?? "").localeCompare((b[sortField] as string) ?? "");
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [projectExpenses, search, categoryFilter, dateFrom, dateTo, sortField, sortDir]);

  const totalAll      = useMemo(() => projectExpenses.reduce((s, e) => s + Number(e.amount), 0), [projectExpenses]);
  const totalFiltered = useMemo(() => filtered.reduce((s, e) => s + Number(e.amount), 0), [filtered]);
  const categoryTotals = useMemo(() => {
    const map: Record<string, number> = {};
    projectExpenses.forEach(e => { map[e.category] = (map[e.category] ?? 0) + Number(e.amount); });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [projectExpenses]);

  // ── Handlers ──────────────────────────────────────────────────────────────
  const toggleSite = (id: string) =>
    setExpandedSites(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const handleSort = (f: SortField) => {
    if (sortField === f) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortField(f); setSortDir("asc"); }
  };

  const openAdd = () => {
    setEditExpense(null);
    setExpenseForm({ ...DEFAULT_EXPENSE_FORM, project_id: selectedProject ?? "" });
    setShowExpense(true);
  };

  const openEdit = (exp: Expense) => {
    setEditExpense(exp);
    setExpenseForm({ project_id: exp.project_id, title: exp.title, amount: String(exp.amount), category: exp.category, date: exp.date, notes: exp.notes ?? "", receipt_url: exp.receipt_url ?? "" });
    setShowExpense(true);
  };

  const handleSaveExpense = async () => {
    const ok = await db.saveExpense({
      project_id: expenseForm.project_id, title: expenseForm.title.trim(),
      amount: parseFloat(expenseForm.amount), category: expenseForm.category,
      date: expenseForm.date, notes: expenseForm.notes.trim() || undefined,
      receipt_url: expenseForm.receipt_url.trim() || undefined,
    }, editExpense?.id);
    if (ok) { setShowExpense(false); setEditExpense(null); }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    let ok = false;
    if (deleteTarget.type === "expense") ok = await db.deleteExpense(deleteTarget.id);
    if (deleteTarget.type === "project") { ok = await db.deleteProject(deleteTarget.id); if (ok && selectedProject === deleteTarget.id) setSelectedProject(null); }
    if (deleteTarget.type === "site")    ok = await db.deleteSite(deleteTarget.id);
    if (ok) setDeleteTarget(null);
  };

  // ── Loading / Error ───────────────────────────────────────────────────────
  if (db.loading) return (
    <div style={S.center}>
      <div style={S.spinner} />
      <p style={{ color: "#6b7280", marginTop: 12, fontSize: 13 }}>Loading…</p>
    </div>
  );

  if (db.error) return (
    <div style={S.center}>
      <p style={{ color: "#dc2626", marginBottom: 14 }}>{db.error}</p>
      <button style={S.retryBtn} onClick={db.fetchAll}>Try Again</button>
    </div>
  );

  return (
    <>
      <style>{FONTS}{`
        *, *::before, *::after { box-sizing: border-box; }
        body { margin: 0; font-family: 'Inter', system-ui, sans-serif; background: #f0fdf4; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-thumb { background: #bbf7d0; border-radius: 99px; }
        input:focus, select:focus, textarea:focus { border-color: #16a34a !important; box-shadow: 0 0 0 3px rgba(22,163,74,0.12) !important; outline: none; }
        input[type="date"]::-webkit-calendar-picker-indicator { opacity: 0.4; cursor: pointer; }
        button { font-family: 'Inter', system-ui, sans-serif; }

        /* Responsive */
        @media (max-width: 768px) {
          .sidebar-desktop { display: none !important; }
          .sidebar-mobile-open { display: flex !important; position: fixed !important; left: 0 !important; top: 0 !important; z-index: 100 !important; box-shadow: 4px 0 24px rgba(0,0,0,0.15) !important; }
          .mobile-overlay { display: block !important; }
          .stats-grid { grid-template-columns: repeat(2, 1fr) !important; }
          .desktop-table { display: none !important; }
          .mobile-cards { display: flex !important; }
          .topbar { display: flex !important; }
        }
        @media (min-width: 769px) {
          .topbar { display: none !important; }
          .sidebar-desktop { display: flex !important; }
        }
      `}</style>

      <div style={S.root}>
        {/* Mobile top bar */}
        <div className="topbar" style={S.topbar}>
          <button style={S.menuBtn} onClick={() => setSidebarOpen(true)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M3 12h18M3 6h18M3 18h18"/>
            </svg>
          </button>
          <span style={S.topbarTitle}>ExpenseTrack</span>
          <button style={{ ...S.menuBtn, background: "#16a34a", color: "#fff" }} onClick={openAdd}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M12 5v14M5 12h14"/>
            </svg>
          </button>
        </div>

        {/* Sidebar */}
        <div className={`sidebar-desktop ${sidebarOpen ? "sidebar-mobile-open" : ""}`}>
          <Sidebar
            sites={db.sites} projects={db.projects} expenses={db.expenses}
            expandedSites={expandedSites} selectedProjectId={selectedProject}
            isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)}
            onToggleSite={toggleSite} onSelectProject={setSelectedProject}
            onAddSite={() => { setSiteName(""); setShowSite(true); }}
            onAddProject={siteId => { setProjectForm({ siteId, name: "", description: "", employeeName: "", budget: "" }); setShowProject(true); }}
            onAddExpense={openAdd}
            onDelete={setDeleteTarget}
            onEditProject={project => {
              setProjectForm({
                siteId: project.site_id,
                name: project.name,
                description: project.description ?? "",
                employeeName: project.employee_name,
                budget: project.budget?.toString() ?? ""
              });
              setShowProject(true);
            }}
          />
        </div>

        {/* Main */}
        <main style={S.main}>
          {!selectedProject || !activeProject ? (
            <div style={S.empty}>
              <div style={S.emptyIcon}>💰</div>
              <h3 style={S.emptyTitle}>Select a project</h3>
              <p style={S.emptySub}>Choose a project from the sidebar to view expenses.</p>
              <button style={S.emptyBtn} onClick={() => setSidebarOpen(true)}>Open Sidebar</button>
            </div>
          ) : (
            <ExpenseTable
              expenses={filtered} totalAll={totalAll} totalFiltered={totalFiltered}
              allCount={projectExpenses.length} budget={activeProject.budget ?? 0}
              search={search} categoryFilter={categoryFilter}
              sortField={sortField} sortDir={sortDir} categoryTotals={categoryTotals}
              dateFrom={dateFrom} dateTo={dateTo}
              projectName={activeProject.name} siteName={activeSite?.name ?? ""}
              projectEmployee={activeProject.employee_name} projectDesc={activeProject.description}
              onSearch={setSearch} onCategoryFilter={setCategoryFilter} onSort={handleSort}
              onDateFrom={setDateFrom} onDateTo={setDateTo}
              onClearDates={() => { setDateFrom(""); setDateTo(""); }}
              onEdit={openEdit} onDelete={setDeleteTarget} onAdd={openAdd}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      {showSite && (
        <AddSiteModal name={siteName} saving={db.saving} onChange={setSiteName}
          onClose={() => setShowSite(false)}
          onSave={async () => { const ok = await db.addSite(siteName); if (ok) setShowSite(false); }} />
      )}
      {showProject && (
        <AddProjectModal {...projectForm} sites={db.sites} saving={db.saving}
          onChange={(f, v) => setProjectForm(p => ({ ...p, [f]: v }))}
          onClose={() => setShowProject(false)}
          onSave={async () => {
            const ok = await db.addProject({ site_id: projectForm.siteId, name: projectForm.name, description: projectForm.description, employee_name: projectForm.employeeName, budget: parseFloat(projectForm.budget) || 0 });
            if (ok) setShowProject(false);
          }} />
      )}
      {showExpense && (
        <ExpenseModal form={expenseForm} isEdit={!!editExpense}
          sites={db.sites} projects={db.projects} saving={db.saving}
          onChange={(f, v) => setExpenseForm(p => ({ ...p, [f]: v }))}
          onClose={() => { setShowExpense(false); setEditExpense(null); }}
          onSave={handleSaveExpense} />
      )}
      {deleteTarget && (
        <DeleteModal target={deleteTarget} saving={db.saving}
          onClose={() => setDeleteTarget(null)} onConfirm={handleDelete} />
      )}
    </>
  );
};

export default ExpensesPage;

const S: Record<string, React.CSSProperties> = {
  root:       { display: "flex", height: "100vh", overflow: "hidden", background: "#f0fdf4" },
  topbar:     { position: "fixed" as const, top: 0, left: 0, right: 0, height: 52, background: "#fff", borderBottom: "1px solid #dcfce7", alignItems: "center", justifyContent: "space-between", padding: "0 14px", zIndex: 50, boxShadow: "0 1px 4px rgba(0,0,0,0.06)" },
  topbarTitle:{ fontSize: 15, fontWeight: 700, color: "#14532d" },
  menuBtn:    { background: "#f0fdf4", border: "none", borderRadius: 8, width: 36, height: 36, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#16a34a" },
  main:       { flex: 1, display: "flex", flexDirection: "column" as const, overflow: "hidden", background: "#fff", marginTop: 0 },
  center:     { display: "flex", flexDirection: "column" as const, alignItems: "center", justifyContent: "center", height: "100vh", background: "#f0fdf4" },
  spinner:    { width: 36, height: 36, border: "3px solid #dcfce7", borderTop: "3px solid #16a34a", borderRadius: "50%", animation: "spin 0.7s linear infinite" },
  retryBtn:   { background: "#16a34a", border: "none", color: "#fff", padding: "10px 22px", borderRadius: 8, cursor: "pointer", fontWeight: 600 },
  empty:      { flex: 1, display: "flex", flexDirection: "column" as const, alignItems: "center", justifyContent: "center", padding: 40, textAlign: "center" as const },
  emptyIcon:  { fontSize: 40, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: 700, color: "#14532d", margin: "0 0 6px" },
  emptySub:   { color: "#6b7280", fontSize: 14, margin: "0 0 16px" },
  emptyBtn:   { background: "#16a34a", border: "none", color: "#fff", padding: "9px 20px", borderRadius: 8, cursor: "pointer", fontWeight: 600, fontSize: 13 },
};