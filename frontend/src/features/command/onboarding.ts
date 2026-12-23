// Device onboarding: what the coordinator tells workers to open, and whether that address is usable.
// We never construct an address. The join URL and QR come from the coordinator; this module only judges them.
// Background (backend/app/coordinator.py update_network_origin): the coordinator rebuilds `join_url` from the HTTP `Host`
// header of the latest request. A loopback Host is replaced by the coordinator's detected LAN IP and its own port; any other
// Host is used as-is. So the address a phone receives depends on how the dashboard reached the coordinator.

export type JoinSeverity = 'error' | 'warn' | 'info';
export interface JoinIssue { id: 'loopback' | 'unparsable' | 'dev-server' | 'differs-from-lan-ip'; severity: JoinSeverity; text: string }
export interface JoinAssessment { status: 'none' | 'usable' | 'attention' | 'unusable'; host: string | null; port: string | null; issues: JoinIssue[] }
export interface JoinContext { pagePort: string; viaProxy: boolean; lanIp: string | null }

export const isLoopbackHost = (h: string): boolean => /^(localhost|127(\.\d{1,3}){3}|0\.0\.0\.0|\[?::1\]?)$/i.test(h);

export function assessJoinUrl(joinUrl: string | null, ctx: JoinContext): JoinAssessment {
  if (!joinUrl) return { status: 'none', host: null, port: null, issues: [] };
  let u: URL;
  try { u = new URL(joinUrl); } catch { return { status: 'unusable', host: null, port: null, issues: [{ id: 'unparsable', severity: 'error', text: 'The coordinator returned a join address that is not a valid URL.' }] }; }
  const host = u.hostname.replace(/^\[|\]$/g, '');
  const port = u.port || (u.protocol === 'https:' ? '443' : '80');
  const issues: JoinIssue[] = [];
  if (isLoopbackHost(host)) {
    issues.push({ id: 'loopback', severity: 'error', text: 'This is a loopback address. A phone or another computer cannot reach it; it only points back at the device that opens it.' });
  } else {
    if (ctx.viaProxy && ctx.pagePort !== '' && port === ctx.pagePort) {
      issues.push({ id: 'dev-server', severity: 'warn', text: 'This address has the same port as the dashboard you are using, so the coordinator derived it from the dashboard proxy\u2019s Host header. Other devices can only use it if the frontend dev server is listening on the network.' });
    }
    if (ctx.lanIp && /^\d{1,3}(\.\d{1,3}){3}$/.test(host) && host !== ctx.lanIp) {
      issues.push({ id: 'differs-from-lan-ip', severity: 'info', text: `The host differs from the LAN IP the coordinator reports (${ctx.lanIp}). Confirm that this is the address your devices should use.` });
    }
  }
  const status = issues.some((i) => i.severity === 'error') ? 'unusable' : issues.some((i) => i.severity === 'warn') ? 'attention' : 'usable';
  return { status, host, port, issues };
}

export const ONBOARDING_GUIDANCE: readonly string[] = [
  'Phones and other computers must be on the same network as the machine running the coordinator.',
  'Open the dashboard through the coordinator\u2019s own LAN address instead of localhost, or use direct-origin mode in Settings, so the join URL and QR code carry an address other devices can reach.',
  'Do not rely on localhost or 127.0.0.1 from a phone: those names always refer to the phone itself.',
  'This dashboard never rewrites the join URL or QR code. It shows exactly what the coordinator returns.',
];
