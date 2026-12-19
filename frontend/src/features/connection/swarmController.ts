import { createStore } from '../../utils/store';
import type { SwarmGateway, SwarmView } from '../../types/swarm';

export type Mode = 'live' | 'simulation';
export interface ControllerState { mode: Mode; view: SwarmView | null; epoch: number }

export interface GatewayFactory { (mode: Mode, epoch: number): SwarmGateway }

/**
 * Owns exactly one gateway at a time. Switching modes stops and discards the previous gateway
 * (closing sockets, aborting requests, clearing timers) before the next one starts, and bumps an
 * epoch so any late event from the old session can never be applied to the new view.
 */
export class SwarmController {
  readonly store = createStore<ControllerState>({ mode: 'live', view: null, epoch: 0 });
  private gw: SwarmGateway | null = null;
  private unsub: (() => void) | null = null;
  constructor(private readonly make: GatewayFactory) {}

  gateway(): SwarmGateway | null { return this.gw; }

  setMode(mode: Mode): void {
    const prev = this.gw;
    this.unsub?.(); this.unsub = null;
    prev?.stop();
    const epoch = this.store.getState().epoch + 1;
    const gw = this.make(mode, epoch);
    this.gw = gw;
    this.store.setState({ mode, epoch, view: gw.getView() });
    this.unsub = gw.subscribe(() => {
      if (this.gw !== gw) return; // late event from a replaced gateway
      this.store.setState({ view: gw.getView() });
    });
    gw.start();
  }

  dispose(): void { this.unsub?.(); this.unsub = null; this.gw?.stop(); this.gw = null; }
}
