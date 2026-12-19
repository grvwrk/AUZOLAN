import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { Glyph } from '../ui/Glyph';
import type { GlyphState } from '../../types/swarm';
import { Button } from '../ui/primitives';

export function Loading({ label = 'Loading' }: { label?: string }) {
  return <p className="fb-row" role="status"><span className="blocks" aria-hidden="true"><i /><i /><i /></span> {label}</p>;
}
export function Skeleton({ lines = 3 }: { lines?: number }) {
  return <div className="skel" aria-hidden="true">{Array.from({ length: lines }, (_, i) => <i key={i} style={{ width: `${90 - i * 15}%` }} />)}</div>;
}
export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return <div className="fb-box"><p className="fb-t">{title}</p>{children && <p className="fb-d">{children}</p>}</div>;
}
export function ErrorState({ title, detail, onRetry }: { title: string; detail?: string; onRetry?: () => void }) {
  return (
    <div className="fb-box st-failure-box" role="alert">
      <p className="fb-t"><Glyph state="failure" size={14} /> {title}</p>
      {detail && <p className="fb-d">{detail}</p>}
      {onRetry && <Button variant="s" onClick={onRetry}>Retry</Button>}
    </div>
  );
}

interface Toast { id: number; text: string; state: GlyphState }
const Ctx = createContext<(text: string, state?: GlyphState) => void>(() => undefined);
export const useToast = () => useContext(Ctx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const n = useRef(0);
  const push = useCallback((text: string, state: GlyphState = 'completed') => {
    const id = ++n.current;
    setItems((x) => [...x.slice(-3), { id, text, state }]);
    window.setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), 5000);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((t) => <div key={t.id} className="toast"><Glyph state={t.state} size={14} /><span>{t.text}</span></div>)}
      </div>
    </Ctx.Provider>
  );
}
