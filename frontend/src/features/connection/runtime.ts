import { createHttpClient } from '../../services/api/http';
import { readApi } from '../../services/api/endpoints';
import { authStore, getPin, markAuth } from '../authentication/auth';
import { configStore, wsUrl } from './backendConfig';
import { LiveSwarmGateway } from './LiveSwarmGateway';
import { SimulationSwarmGateway } from '../simulation/SimulationSwarmGateway';
import { SwarmController } from './swarmController';

export const http = createHttpClient({
  origin: () => configStore.getState().origin,
  pin: getPin,
  onUnauthorized: () => markAuth('invalid'),
});
export const api = readApi(http);

export const controller = new SwarmController((mode, epoch) =>
  mode === 'live'
    ? new LiveSwarmGateway({ epoch, api, wsUrl: () => wsUrl('/ws/dashboard', configStore.getState().origin, window.location) })
    : new SimulationSwarmGateway({ epoch }),
);

/** Checks the PIN against GET /api/auth/verify. Read-only; never mutates the coordinator. */
export async function verifyPin(): Promise<boolean> {
  const r = await api.verifyAuth();
  if (r.ok && r.value) { markAuth('verified'); return true; }
  markAuth(r.ok ? 'invalid' : authStore.getState().status);
  return false;
}
