// ─── components/Icons.tsx ────────────────────────────────────────────────────
import React from "react";

const ic = (d: React.ReactNode, size = 16) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    {d}
  </svg>
);

export const Icons = {
  Folder:   ({ open }: { open?: boolean }) => ic(
    open ? <path d="M5 19a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v1M5 19h14a2 2 0 0 0 2-2v-5a2 2 0 0 0-2-2H9a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2z" />
           : <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" />, 16),
  Project:  () => ic(<><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 9h6M9 13h6M9 17h4"/></>, 15),
  Plus:     () => ic(<path d="M12 5v14M5 12h14" strokeWidth="2.5"/>, 15),
  Search:   () => ic(<><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></>, 16),
  Edit:     () => ic(<><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></>, 15),
  Trash:    () => ic(<><polyline points="3,6 5,6 21,6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></>, 15),
  ChevronD: () => ic(<path d="M6 9l6 6 6-6"/>, 14),
  ChevronR: () => ic(<path d="M9 18l6-6-6-6"/>, 14),
  Receipt:  () => ic(<><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1z"/><path d="M9 7h6M9 11h6M9 15h4"/></>, 20),
  Globe:    () => ic(<><circle cx="12" cy="12" r="10"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/><path d="M2 12h20"/></>, 14),
  TrendUp:  () => ic(<><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></>, 15),
  Filter:   () => ic(<><line x1="4" y1="6" x2="20" y2="6"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="11" y1="18" x2="13" y2="18"/></>, 15),
  Sort:     () => ic(<path d="M3 6h18M7 12h10M11 18h2"/>, 15),
  Menu:     () => ic(<path d="M3 12h18M3 6h18M3 18h18"/>, 20),
  Close:    () => ic(<path d="M18 6 6 18M6 6l12 12"/>, 18),
  Money:    () => ic(<><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 12h.01M18 12h.01"/></>, 16),
  Building: () => ic(<><path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-4h6v4"/></>, 16),
};