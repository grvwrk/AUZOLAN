import { useEffect, useId, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import { Glyph } from './Glyph';

/** Provenance tag (Phase 01 `.pv`). */
export type PvKind = 'conf' | 'prop' | 'opt' | 'sim' | 'fut';
export function Provenance({ kind, children }: { kind: PvKind; children: ReactNode }) {
  return <span className={`pv pv-${kind}`}>{children}</span>;
}

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> { variant?: 'p' | 's'; loading?: boolean; error?: boolean; arrow?: boolean }
export function Button({ variant = 'p', loading, error, arrow, className, children, disabled, ...rest }: BtnProps) {
  const cls = ['btn', `btn-${variant}`, loading ? 'is-loading' : '', error ? 'is-error' : '', className ?? ''].filter(Boolean).join(' ');
  return (
    <button type="button" {...rest} className={cls} disabled={disabled} aria-busy={loading || undefined}>
      {loading && <span className="blocks" aria-hidden="true"><i /><i /><i /></span>}
      {error && <Glyph state="failure" size={14} />}
      {children}
      {arrow && <span className="ar" aria-hidden="true">→</span>}
    </button>
  );
}

export function Switch({ checked, onChange, labelledBy }: { checked: boolean; onChange: (v: boolean) => void; labelledBy?: string }) {
  return <button type="button" role="switch" className="switch" aria-checked={checked} aria-labelledby={labelledBy} onClick={() => onChange(!checked)} />;
}

export function ErrorMessage({ children }: { children: ReactNode }) {
  return <div className="err-msg" role="alert"><Glyph state="failure" size={14} /><span>{children}</span></div>;
}

/** Roving-tabindex tabs (arrow/Home/End), as in the Phase 01 specimen. */
export function Tabs({ tabs, label }: { tabs: Array<{ id: string; label: string; panel: ReactNode }>; label: string }) {
  const [sel, setSel] = useState(0);
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const base = useId();
  const [ind, setInd] = useState({ w: 0, x: 0 });
  useLayoutEffect(() => {
    const place = () => { const t = refs.current[sel]; if (t) setInd({ w: t.offsetWidth, x: t.offsetLeft }); };
    place();
    window.addEventListener('resize', place);
    void document.fonts?.ready.then(place);
    return () => window.removeEventListener('resize', place);
  }, [sel]);
  const key = (e: ReactKeyboardEvent, i: number) => {
    const n = tabs.length; let t = -1;
    if (e.key === 'ArrowRight') t = (i + 1) % n; else if (e.key === 'ArrowLeft') t = (i + n - 1) % n; else if (e.key === 'Home') t = 0; else if (e.key === 'End') t = n - 1;
    if (t > -1) { e.preventDefault(); setSel(t); refs.current[t]?.focus(); }
  };
  return (
    <div className="tabs">
      <div role="tablist" aria-label={label} className="tl">
        {tabs.map((t, i) => (
          <button key={t.id} ref={(el) => { refs.current[i] = el; }} role="tab" type="button" id={`${base}-t-${t.id}`} aria-controls={`${base}-p-${t.id}`}
            aria-selected={sel === i} tabIndex={sel === i ? 0 : -1} onClick={() => setSel(i)} onKeyDown={(e) => key(e, i)}>{t.label}</button>
        ))}
        <span className="ind" aria-hidden="true" style={{ width: ind.w, transform: `translateX(${ind.x}px)` }} />
      </div>
      {tabs.map((t, i) => <div key={t.id} role="tabpanel" id={`${base}-p-${t.id}`} aria-labelledby={`${base}-t-${t.id}`} hidden={sel !== i}>{t.panel}</div>)}
    </div>
  );
}

/** Tooltip: appears on hover (300ms) / focus, dismissed with Escape. */
export function Tooltip({ text, children }: { text: string; children: ReactNode }) {
  const [on, setOn] = useState(false);
  const tm = useRef<number | undefined>(undefined);
  const id = useId();
  const show = (d: number) => { window.clearTimeout(tm.current); tm.current = window.setTimeout(() => setOn(true), d); };
  const hide = () => { window.clearTimeout(tm.current); setOn(false); };
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') hide(); }; document.addEventListener('keydown', k); return () => { document.removeEventListener('keydown', k); window.clearTimeout(tm.current); }; }, []);
  return (
    <span className="tip-host" onMouseEnter={() => show(300)} onMouseLeave={hide} onFocus={() => show(0)} onBlur={hide} aria-describedby={id}>
      {children}
      <span role="tooltip" id={id} className={`tip${on ? ' on' : ''}`}>{text}</span>
    </span>
  );
}

/** Modal dialog with focus trap + Esc + focus restore. */
export function Dialog({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const tid = useId();
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const el = ref.current!;
    const foc = () => Array.from(el.querySelectorAll<HTMLElement>('button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])')).filter((x) => !x.hasAttribute('disabled'));
    foc()[0]?.focus();
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); return; }
      if (e.key !== 'Tab') return;
      const f = foc(); if (!f.length) return;
      const first = f[0]!, last = f[f.length - 1]!;
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', k);
    return () => { document.removeEventListener('keydown', k); prev?.focus(); };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="dlg-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} className="dlg" role="dialog" aria-modal="true" aria-labelledby={tid}>
        <h2 id={tid}>{title}</h2>
        {children}
      </div>
    </div>
  );
}

export function SectionHeader({ kicker, title, children }: { kicker?: string; title: string; children?: ReactNode }) {
  return <header className="sec-h">{kicker && <p className="lbl">{kicker}</p>}<h1>{title}</h1>{children}</header>;
}
