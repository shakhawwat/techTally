import type { ConnectivityStatus } from './offlineTypes';

export class ConnectivityService {
  private static instance: ConnectivityService;
  private status: ConnectivityStatus = 'online';
  private listeners: Set<(status: ConnectivityStatus) => void> = new Set();
  private lastCheckedAt: number | null = null;
  private lastSuccessfulPingAt: number | null = null;
  private consecutiveFailures = 0;
  private manualOffline = false;

  private constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => this.handleNetworkEvent(true));
      window.addEventListener('offline', () => this.handleNetworkEvent(false));
      this.status = navigator.onLine ? 'online' : 'offline';
    }
  }

  public static getInstance(): ConnectivityService {
    if (!ConnectivityService.instance) {
      ConnectivityService.instance = new ConnectivityService();
    }
    return ConnectivityService.instance;
  }

  public getStatus(): ConnectivityStatus {
    return this.manualOffline ? 'offline' : this.status;
  }

  public isOnline(): boolean {
    return this.getStatus() === 'online';
  }

  public isOffline(): boolean {
    return this.getStatus() === 'offline';
  }

  public isBackendUnavailable(): boolean {
    return this.getStatus() === 'backendUnavailable';
  }

  public isOnlineAndReachable(): boolean {
    return this.isOnline() && !this.manualOffline;
  }

  public getLastCheckedAt(): number | null {
    return this.lastCheckedAt;
  }

  public getLastSuccessfulPingAt(): number | null {
    return this.lastSuccessfulPingAt;
  }

  public subscribe(listener: (status: ConnectivityStatus) => void): () => void {
    this.listeners.add(listener);
    listener(this.getStatus());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify(): void {
    const current = this.getStatus();
    this.listeners.forEach((fn) => fn(current));
  }

  public simulateStatus(newStatus: ConnectivityStatus): void {
    this.manualOffline = (newStatus === 'offline');
    this.status = newStatus;
    this.notify();
  }

  public setOffline(offline: boolean): void {
    this.manualOffline = offline;
    this.status = offline ? 'offline' : 'online';
    this.notify();
  }

  private handleNetworkEvent(isOnline: boolean): void {
    if (this.manualOffline) return;
    if (!isOnline) {
      this.status = 'offline';
      this.notify();
    } else {
      this.checkReachability();
    }
  }

  public async checkReachability(): Promise<ConnectivityStatus> {
    if (this.manualOffline) {
      return 'offline';
    }

    this.lastCheckedAt = Date.now();

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);

      const baseUrl = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
      const response = await fetch(`${baseUrl}/api/v1/health`, {
        method: 'GET',
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        this.status = 'online';
        this.consecutiveFailures = 0;
        this.lastSuccessfulPingAt = Date.now();
      } else if (response.status === 401 || response.status === 403) {
        this.status = 'authRequired';
      } else {
        this.consecutiveFailures++;
        this.status = this.consecutiveFailures >= 2 ? 'backendUnavailable' : 'offline';
      }
    } catch {
      this.consecutiveFailures++;
      this.status = this.consecutiveFailures >= 2 ? 'backendUnavailable' : 'offline';
    }

    this.notify();
    return this.status;
  }
}
