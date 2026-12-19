import { createContext, useCallback, useContext, useEffect, useMemo, useState, type AnchorHTMLAttributes, type ReactNode } from 'react';

// Minimal in-house History-API router. React Router could not be installed in the Phase 02B build
// environment (no registry access). The surface (Link, useLocation, navigate, <Routes>) is small
// on purpose so it can be replaced by react-router-dom without touching pages.
interface Nav { path: string; navigate: (to: string) => void }
const Ctx = createContext<Nav>({ path: '/', navigate: () => undefined });
export const useRouter = (): Nav => useContext(Ctx);

const norm = (p: string): string => (p.length > 1 ? p.replace(/\/+$/, '') : p) || '/';

export function Router({ children, initialPath }: { children: ReactNode; initialPath?: string }) {
  const [path, setPath] = useState(() => (initialPath !== undefined ? norm(initialPath) : norm(window.location.pathname)));
  useEffect(() => { const f = () => setPath(norm(window.location.pathname)); window.addEventListener('popstate', f); return () => window.removeEventListener('popstate', f); }, []);
  const navigate = useCallback((to: string) => { if (norm(to) === norm(window.location.pathname)) return; window.history.pushState({}, '', to); setPath(norm(to)); window.scrollTo(0, 0); }, []);
  const v = useMemo(() => ({ path, navigate }), [path, navigate]);
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}

export function Link({ to, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }) {
  const { navigate, path } = useRouter();
  return (
    <a {...rest} href={to} aria-current={norm(to) === path ? 'page' : rest['aria-current']}
      onClick={(e) => { onClick?.(e); if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); navigate(to); }} />
  );
}

export interface RouteDef { path: string; element: ReactNode }
export function Routes({ routes, fallback }: { routes: RouteDef[]; fallback: ReactNode }) {
  const { path } = useRouter();
  const hit = routes.find((r) => r.path === path);
  return <>{hit ? hit.element : fallback}</>;
}
