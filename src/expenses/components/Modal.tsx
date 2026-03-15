// ─── components/Modal.tsx ────────────────────────────────────────────────────
import React from "react";

type ModalProps  = { title: string; onClose: () => void; children: React.ReactNode; width?: number };
type FooterProps = { onCancel: () => void; onSave: () => void; saveLabel: string; disabled?: boolean; danger?: boolean };

export const Modal = ({ title, onClose, children, width = 500 }: ModalProps) => (
  <div style={S.overlay} onClick={e => e.target === e.currentTarget && onClose()}>
    <div style={{ ...S.box, maxWidth: width }}>
      <div style={S.header}>
        <h2 style={S.title}>{title}</h2>
        <button style={S.closeBtn} onClick={onClose}>✕</button>
      </div>
      <div style={S.body}>{children}</div>
    </div>
  </div>
);

export const Label    = ({ children }: { children: React.ReactNode }) => <label style={S.label}>{children}</label>;
export const Input    = (p: React.InputHTMLAttributes<HTMLInputElement>)       => <input    {...p} style={{ ...S.input, ...(p.style ?? {}) }} />;
export const Select   = (p: React.SelectHTMLAttributes<HTMLSelectElement>)     => <select   {...p} style={{ ...S.input, ...(p.style ?? {}) }} />;
export const Textarea = (p: React.TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} rows={3} style={{ ...S.input, resize: "vertical", ...(p.style ?? {}) }} />;

export const ModalFooter = ({ onCancel, onSave, saveLabel, disabled, danger }: FooterProps) => (
  <div style={S.footer}>
    <button style={S.cancelBtn} onClick={onCancel}>Cancel</button>
    <button style={{ ...S.saveBtn, ...(danger ? S.dangerBtn : {}), ...(disabled ? S.disabledBtn : {}) }}
      onClick={onSave} disabled={disabled}>{saveLabel}</button>
  </div>
);

const S: Record<string, React.CSSProperties> = {
  overlay:    { position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16, backdropFilter: "blur(3px)" },
  box:        { background: "#fff", borderRadius: 16, width: "100%", boxShadow: "0 20px 60px rgba(0,0,0,0.15)", overflow: "hidden" },
  header:     { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 20px 0" },
  title:      { fontSize: 16, fontWeight: 700, color: "#14532d", margin: 0, fontFamily: "'Inter', sans-serif" },
  closeBtn:   { background: "#f0fdf4", border: "none", borderRadius: 8, width: 30, height: 30, cursor: "pointer", color: "#16a34a", fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center" },
  body:       { padding: "14px 20px 20px", display: "flex", flexDirection: "column", gap: 10, maxHeight: "78vh", overflowY: "auto" },
  label:      { fontSize: 11.5, fontWeight: 600, color: "#166534", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 3, display: "block" },
  input:      { width: "100%", background: "#f0fdf4", border: "1.5px solid #bbf7d0", borderRadius: 8, color: "#14532d", padding: "9px 12px", fontSize: 14, outline: "none", fontFamily: "'Inter', sans-serif", boxSizing: "border-box" },
  footer:     { display: "flex", justifyContent: "flex-end", gap: 10, paddingTop: 6 },
  cancelBtn:  { background: "#f0fdf4", border: "1.5px solid #bbf7d0", color: "#16a34a", fontWeight: 600, fontSize: 13, padding: "9px 20px", borderRadius: 8, cursor: "pointer" },
  saveBtn:    { background: "#16a34a", border: "none", color: "#fff", fontWeight: 700, fontSize: 13, padding: "9px 22px", borderRadius: 8, cursor: "pointer", boxShadow: "0 4px 12px rgba(22,163,74,0.3)" },
  dangerBtn:  { background: "#dc2626", boxShadow: "0 4px 12px rgba(220,38,38,0.3)" },
  disabledBtn:{ opacity: 0.45, cursor: "not-allowed", boxShadow: "none" },
};