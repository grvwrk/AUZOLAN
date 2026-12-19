// WEAK VERIFICATION AID — NOT part of the product. @types/react could not be installed offline.
// This crude shim lets `tsc` check our own TSX for undefined identifiers, bad imports and
// non-React typing errors. It does NOT validate JSX attributes. Delete after `npm install`.
declare module 'react' {
  export type ReactNode = any;
  export type ReactElement = any;
  export type CSSProperties = Record<string, any>;
  export type ButtonHTMLAttributes<T> = Record<string, any>;
  export type AnchorHTMLAttributes<T> = Record<string, any>;
  export interface KeyboardEvent<T = Element> { key: string; shiftKey: boolean; target: EventTarget; currentTarget: T & Element; preventDefault(): void; stopPropagation(): void; metaKey: boolean; ctrlKey: boolean; altKey: boolean; defaultPrevented: boolean }
  export interface MouseEvent<T = Element> { button: number; metaKey: boolean; ctrlKey: boolean; shiftKey: boolean; altKey: boolean; defaultPrevented: boolean; target: EventTarget; currentTarget: T & Element; preventDefault(): void }
  export function useState<S>(i: S | (() => S)): [S, (v: S | ((p: S) => S)) => void];
  export function useEffect(f: () => void | (() => void), d?: readonly unknown[]): void;
  export function useLayoutEffect(f: () => void | (() => void), d?: readonly unknown[]): void;
  export function useRef<T>(i: T): { current: T };
  export function useRef<T>(i: T | null): { current: T | null };
  export function useId(): string;
  export function useMemo<T>(f: () => T, d: readonly unknown[]): T;
  export function useCallback<T extends (...a: any[]) => any>(f: T, d: readonly unknown[]): T;
  export function useContext<T>(c: Context<T>): T;
  export function useSyncExternalStore<T>(s: (l: () => void) => () => void, g: () => T, sg?: () => T): T;
  export interface Context<T> { Provider: any; _t?: T }
  export function createContext<T>(d: T): Context<T>;
  export function StrictMode(p: { children?: any }): any;
  export const Fragment: any;
}
declare module 'react/jsx-runtime' { export const jsx: any, jsxs: any, Fragment: any }
declare module 'react-dom/client' { export function createRoot(e: Element): { render(n: any): void } }
declare namespace React {
  type CSSProperties = Record<string, any>;
  interface KeyboardEvent<T = Element> { key: string; preventDefault(): void; target: EventTarget; currentTarget: T & Element }
}
declare namespace JSX {
  type Element = any;
  interface IntrinsicAttributes { key?: any }
  type H = (e: any) => void;
  interface Attrs { [k: string]: any; ref?: ((el: any) => void) | { current: any }; onClick?: H; onChange?: H; onKeyDown?: H; onMouseDown?: H; onMouseEnter?: H; onMouseLeave?: H; onFocus?: H; onBlur?: H; onInput?: H }
  interface IntrinsicElements { [k: string]: Attrs }
  interface ElementChildrenAttribute { children: {} }
}
declare module '*.css';
