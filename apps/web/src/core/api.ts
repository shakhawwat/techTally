export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
}

const BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

class ApiClient {
  private accessToken: string | null = null;
  private refreshPromise: Promise<boolean> | null = null;
  private activeBusinessId: string | null = null;

  private resolveUrl(path: string): string {
    if (path.startsWith('http://') || path.startsWith('https://')) {
      return path;
    }
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `${BASE_URL}${cleanPath}`;
  }

  setAccessToken(token: string | null) {
    this.accessToken = token;
  }

  getAccessToken(): string | null {
    return this.accessToken;
  }

  setActiveBusinessId(businessId: string | null) {
    this.activeBusinessId = businessId;
  }

  getActiveBusinessId(): string | null {
    return this.activeBusinessId;
  }

  async request<T = any>(
    path: string,
    options: RequestInit = {},
    retryOn401 = true
  ): Promise<ApiResponse<T>> {
    const headers = new Headers(options.headers || {});
    headers.set('Content-Type', 'application/json');

    if (this.accessToken) {
      headers.set('Authorization', `Bearer ${this.accessToken}`);
    }

    if (this.activeBusinessId) {
      headers.set('x-business-id', this.activeBusinessId);
    }

    try {
      const response = await fetch(this.resolveUrl(path), {
        ...options,
        headers,
        credentials: 'include', // sends HttpOnly refresh token cookie
      });

      // Handle 401 Unauthorized with single-flight refresh token flow
      if (response.status === 401 && retryOn401 && !path.includes('/auth/login') && !path.includes('/auth/register')) {
        const refreshed = await this.refreshToken();
        if (refreshed) {
          return this.request<T>(path, options, false);
        }
      }

      const json = await response.json().catch(() => ({}));
      if (!response.ok) {
        return {
          success: false,
          error: json.error || {
            code: `HTTP_${response.status}`,
            message: json.message || response.statusText || 'Request failed',
          },
        };
      }

      return json;
    } catch (err: any) {
      return {
        success: false,
        error: {
          code: 'NETWORK_ERROR',
          message: err.message || 'Network request failed',
        },
      };
    }
  }

  async refreshToken(): Promise<boolean> {
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = (async () => {
      try {
        const res = await fetch(this.resolveUrl('/api/v1/auth/refresh'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
        });

        if (!res.ok) {
          this.accessToken = null;
          return false;
        }

        const data = await res.json();
        if (data.success && data.data?.accessToken) {
          this.accessToken = data.data.accessToken;
          return true;
        }

        this.accessToken = null;
        return false;
      } catch {
        this.accessToken = null;
        return false;
      } finally {
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }
}

export const api = new ApiClient();
