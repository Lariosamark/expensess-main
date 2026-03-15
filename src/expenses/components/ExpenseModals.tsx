// ─── components/ExpenseModals.tsx ────────────────────────────────────────────
import React, { useRef, useState } from "react";
import type { Site, Project, DeleteTarget, ExpenseFormState } from "../types";
import { Modal, Label, Input, Textarea, Select, ModalFooter } from "./Modal";
import { CATEGORIES, SITE_OPTIONS, fmt } from "../constants";

// ── Add Branch ────────────────────────────────────────────────────────────────
type AddSiteProps = { name: string; saving: boolean; onChange: (v: string) => void; onSave: () => void; onClose: () => void };

export const AddSiteModal = ({ name, saving, onChange, onSave, onClose }: AddSiteProps) => (
  <Modal title="Add Branch" onClose={onClose} width={420}>
    <Label>Select Branch *</Label>
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {SITE_OPTIONS.map(({ label, sub }) => {
        const active = name === label;
        return (
          <div key={label} onClick={() => onChange(label)}
            style={{ ...S.optCard, ...(active ? S.optCardOn : {}) }}>
            <div style={{ ...S.optDot, ...(active ? S.optDotOn : {}) }} />
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: active ? "#14532d" : "#374151" }}>{label}</div>
              <div style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}>{sub}</div>
            </div>
            {active && <span style={S.check}>✓</span>}
          </div>
        );
      })}
    </div>
    <ModalFooter onCancel={onClose} onSave={onSave} saveLabel={saving ? "Saving…" : "Add Branch"} disabled={saving || !name} />
  </Modal>
);

// ── Add Project ───────────────────────────────────────────────────────────────
type AddProjectProps = {
  siteId: string; name: string; description: string; employeeName: string; budget: string;
  sites: Site[]; saving: boolean;
  onChange: (f: "siteId"|"name"|"description"|"employeeName"|"budget", v: string) => void;
  onSave: () => void; onClose: () => void;
};

export const AddProjectModal = ({ siteId, name, description, employeeName, budget, sites, saving, onChange, onSave, onClose }: AddProjectProps) => (
  <Modal title="Add Project" onClose={onClose}>
    <div style={S.grid}>
      <div style={S.full}>
        <Label>Branch *</Label>
        <Select value={siteId} onChange={e => onChange("siteId", e.target.value)}>
          <option value="">Select a branch</option>
          {sites.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </Select>
      </div>
      <div style={S.full}>
        <Label>Project Name *</Label>
        <Input autoFocus placeholder="e.g. Building A Renovation" value={name} onChange={e => onChange("name", e.target.value)} />
      </div>
      <div style={S.full}>
        <Label>Employee In Charge *</Label>
        <Input placeholder="Full name" value={employeeName} onChange={e => onChange("employeeName", e.target.value)} />
      </div>
      <div>
        <Label>Budget (PHP) *</Label>
        <Input type="number" min="0" step="0.01" placeholder="0.00" value={budget} onChange={e => onChange("budget", e.target.value)} />
        {budget && parseFloat(budget) > 0 && (
          <p style={S.hint}>Budget: <strong>{fmt(parseFloat(budget))}</strong></p>
        )}
      </div>
      <div>
        <Label>Description</Label>
        <Textarea placeholder="Optional…" value={description} onChange={e => onChange("description", e.target.value)} />
      </div>
    </div>
    <ModalFooter onCancel={onClose} onSave={onSave} saveLabel={saving ? "Saving…" : "Add Project"}
      disabled={saving || !name.trim() || !siteId || !employeeName.trim() || !budget || parseFloat(budget) <= 0} />
  </Modal>
);

// ── Add / Edit Expense ────────────────────────────────────────────────────────
type ExpenseModalProps = {
  form: ExpenseFormState; isEdit: boolean; sites: Site[]; projects: Project[]; saving: boolean;
  onChange: (f: keyof ExpenseFormState, v: string) => void; onSave: () => void; onClose: () => void;
};

export const ExpenseModal = ({ form, isEdit, sites, projects, saving, onChange, onSave, onClose }: ExpenseModalProps) => {
  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef  = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string>(form.receipt_url ?? "");

  const handleFile = (file: File | null) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { const b64 = reader.result as string; setPreview(b64); onChange("receipt_url", b64); };
    reader.readAsDataURL(file);
  };

  return (
    <Modal title={isEdit ? "Edit Expense" : "New Expense"} onClose={onClose}>
      <div style={S.grid}>
        <div style={S.full}>
          <Label>Project *</Label>
          <Select value={form.project_id} onChange={e => onChange("project_id", e.target.value)}>
            <option value="">Select project</option>
            {sites.map(site => (
              <optgroup key={site.id} label={site.name}>
                {projects.filter(p => p.site_id === site.id).map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </optgroup>
            ))}
          </Select>
        </div>
        <div style={S.full}>
          <Label>Title *</Label>
          <Input autoFocus placeholder="e.g. Cement bags, Fuel…" value={form.title} onChange={e => onChange("title", e.target.value)} />
        </div>
        <div>
          <Label>Amount (PHP) *</Label>
          <Input type="number" min="0" step="0.01" placeholder="0.00" value={form.amount} onChange={e => onChange("amount", e.target.value)} />
        </div>
        <div>
          <Label>Date *</Label>
          <Input type="date" value={form.date} onChange={e => onChange("date", e.target.value)} />
        </div>
        <div style={S.full}>
          <Label>Category *</Label>
          <Select value={form.category} onChange={e => onChange("category", e.target.value)}>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </Select>
        </div>
        <div style={S.full}>
          <Label>Notes</Label>
          <Textarea placeholder="Optional notes…" value={form.notes} onChange={e => onChange("notes", e.target.value)} />
        </div>
        <div style={S.full}>
          <Label>Receipt Photo</Label>
          {preview ? (
            <div style={S.prevWrap}>
              <img src={preview} alt="Receipt" style={S.prevImg} />
              <button style={S.prevRemove} onClick={() => { setPreview(""); onChange("receipt_url", ""); }}>✕ Remove</button>
            </div>
          ) : (
            <div style={S.pickerRow}>
              <button style={S.pickBtn} onClick={() => galleryRef.current?.click()} type="button">
                🖼️<span>Gallery</span>
              </button>
              <button style={{ ...S.pickBtn, ...S.pickBtnCam }} onClick={() => cameraRef.current?.click()} type="button">
                📷<span>Camera</span>
              </button>
              <input ref={galleryRef} type="file" accept="image/*" style={{ display: "none" }} onChange={e => handleFile(e.target.files?.[0] ?? null)} />
              <input ref={cameraRef} type="file" accept="image/*" capture="environment" style={{ display: "none" }} onChange={e => handleFile(e.target.files?.[0] ?? null)} />
            </div>
          )}
        </div>
      </div>
      <ModalFooter onCancel={onClose} onSave={onSave}
        saveLabel={saving ? "Saving…" : isEdit ? "Update" : "Add Expense"}
        disabled={saving || !form.title.trim() || !form.amount || !form.project_id} />
    </Modal>
  );
};

// ── Delete ────────────────────────────────────────────────────────────────────
type DeleteModalProps = { target: DeleteTarget; saving: boolean; onConfirm: () => void; onClose: () => void };

export const DeleteModal = ({ target, saving, onConfirm, onClose }: DeleteModalProps) => (
  <Modal title="Confirm Delete" onClose={onClose} width={400}>
    <div style={{ textAlign: "center", padding: "8px 0" }}>
      <div style={S.trashCircle}>🗑️</div>
      <p style={{ color: "#374151", fontSize: 14, lineHeight: 1.7, margin: "12px 0 0" }}>
        Delete <strong>"{target.name}"</strong>?
        {target.type !== "expense" && <span style={{ color: "#dc2626" }}> All {target.type === "site" ? "projects & expenses" : "expenses"} will also be removed.</span>}
        <br /><span style={{ color: "#9ca3af", fontSize: 12 }}>This cannot be undone.</span>
      </p>
    </div>
    <ModalFooter onCancel={onClose} onSave={onConfirm} saveLabel={saving ? "Deleting…" : "Delete"} disabled={saving} danger />
  </Modal>
);

// ── Edit Project ──────────────────────────────────────────────────────────────
type EditProjectProps = {
  id: string; name: string; description: string;
  employeeName: string; budget: string; spent: number;
  saving: boolean;
  onChange: (f: "name"|"description"|"employeeName"|"budget", v: string) => void;
  onSave: () => void; onClose: () => void;
};

export const EditProjectModal = ({
  name, description, employeeName, budget, spent,
  saving, onChange, onSave, onClose,
}: EditProjectProps) => {
  const budgetNum   = parseFloat(budget) || 0;
  const remaining   = budgetNum - spent;
  const over        = remaining < 0;

  return (
    <Modal title="Edit Project" onClose={onClose}>
      <div style={S.grid}>
        <div style={S.full}>
          <Label>Project Name *</Label>
          <Input autoFocus placeholder="Project name" value={name} onChange={e => onChange("name", e.target.value)} />
        </div>
        <div style={S.full}>
          <Label>Employee In Charge *</Label>
          <Input placeholder="Full name" value={employeeName} onChange={e => onChange("employeeName", e.target.value)} />
        </div>
        <div style={S.full}>
          <Label>Project Budget (PHP) *</Label>
          <Input type="number" min="0" step="0.01" placeholder="0.00"
            value={budget} onChange={e => onChange("budget", e.target.value)} />

          {/* Budget status bar */}
          {budgetNum > 0 && (
            <div style={EP.budgetStatus}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ fontSize: 12, color: "#6b7280" }}>
                  Already spent: <strong style={{ color: over ? "#dc2626" : "#14532d" }}>{fmt(spent)}</strong>
                </span>
                <span style={{ fontSize: 12, fontWeight: 700, color: over ? "#dc2626" : "#16a34a" }}>
                  {over ? `⚠ Over by ${fmt(Math.abs(remaining))}` : `${fmt(remaining)} remaining`}
                </span>
              </div>
              <div style={{ height: 6, background: "#e5e7eb", borderRadius: 99, overflow: "hidden" }}>
                <div style={{
                  height: "100%", borderRadius: 99, transition: "width 0.4s",
                  width: `${Math.min((spent / budgetNum) * 100, 100)}%`,
                  background: over ? "#dc2626" : spent / budgetNum > 0.8 ? "#f59e0b" : "#16a34a",
                }} />
              </div>
              {over && (
                <p style={EP.overHint}>
                  💡 The current budget is fully used. Increase it to cover remaining expenses.
                </p>
              )}
            </div>
          )}

          {budgetNum > 0 && !over && (
            <p style={S.hint}>New budget: <strong>{fmt(budgetNum)}</strong></p>
          )}
        </div>
        <div style={S.full}>
          <Label>Description</Label>
          <Textarea placeholder="Optional…" value={description} onChange={e => onChange("description", e.target.value)} />
        </div>
      </div>
      <ModalFooter onCancel={onClose} onSave={onSave}
        saveLabel={saving ? "Saving…" : "Save Changes"}
        disabled={saving || !name.trim() || !employeeName.trim() || !budget || parseFloat(budget) <= 0} />
    </Modal>
  );
};

const EP: Record<string, React.CSSProperties> = {
  budgetStatus: { marginTop: 8, background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: 8, padding: "10px 12px" },
  overHint:     { fontSize: 12, color: "#dc2626", background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 6, padding: "6px 10px", margin: "8px 0 0" },
};

const S: Record<string, React.CSSProperties> = {
  grid:        { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 14px" },
  full:        { gridColumn: "1 / -1" },
  hint:        { fontSize: 12, color: "#16a34a", background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 6, padding: "5px 10px", margin: "4px 0 0" },
  optCard:     { display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", borderRadius: 10, border: "1.5px solid #d1fae5", background: "#f9fafb", cursor: "pointer", position: "relative" },
  optCardOn:   { border: "1.5px solid #16a34a", background: "#f0fdf4" },
  optDot:      { width: 16, height: 16, borderRadius: "50%", border: "2px solid #d1d5db", flexShrink: 0 },
  optDotOn:    { border: "2px solid #16a34a", background: "#16a34a" },
  check:       { position: "absolute", right: 14, color: "#16a34a", fontWeight: 700 },
  pickerRow:   { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 },
  pickBtn:     { display: "flex", flexDirection: "column", alignItems: "center", gap: 6, padding: "16px", borderRadius: 10, border: "1.5px dashed #bbf7d0", background: "#f0fdf4", cursor: "pointer", fontSize: 12, fontWeight: 600, color: "#166534" },
  pickBtnCam:  { border: "1.5px dashed #6ee7b7", background: "#ecfdf5" },
  prevWrap:    { position: "relative", borderRadius: 10, overflow: "hidden", border: "1.5px solid #bbf7d0" },
  prevImg:     { width: "100%", maxHeight: 180, objectFit: "cover", display: "block" },
  prevRemove:  { position: "absolute", bottom: 8, right: 8, background: "rgba(220,38,38,0.9)", border: "none", color: "#fff", fontSize: 11, fontWeight: 700, padding: "4px 10px", borderRadius: 6, cursor: "pointer" },
  trashCircle: { width: 52, height: 52, background: "#fef2f2", borderRadius: "50%", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 24 },
};