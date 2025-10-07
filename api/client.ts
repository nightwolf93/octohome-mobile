import type { APIResponse } from './types';

export interface ApiClientConfig {
  baseURL: string;
  apiKey?: string;
  timeout?: number;
}

export class ApiError extends Error {
  public status: number;
  public statusText: string;
  public data?: APIResponse;

  constructor(
    status: number,
    statusText: string,
    data?: APIResponse,
    message?: string
  ) {
    super(message || data?.error || statusText);
    this.name = 'ApiError';
    this.status = status;
    this.statusText = statusText;
    this.data = data;
  }
}

export class ApiClient {
  private _baseURL: string;
  private apiKey?: string;
  private timeout: number;

  constructor(config: ApiClientConfig) {
    this._baseURL = config.baseURL;
    this.apiKey = config.apiKey;
    this.timeout = config.timeout || 10000;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<APIResponse<T>> {
    const url = `${this._baseURL}${endpoint}`;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    // Add API key if available
    if (this.apiKey && !endpoint.startsWith('/ws/')) {
      headers['X-API-Key'] = this.apiKey;
    }

    const config: RequestInit = {
      ...options,
      headers,
    };

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(url, {
        ...config,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        let errorData: APIResponse | undefined;
        try {
          errorData = await response.json();
        } catch {
          // Ignore JSON parse errors for error responses
        }

        throw new ApiError(
          response.status,
          response.statusText,
          errorData,
          `HTTP ${response.status}: ${response.statusText}`
        );
      }

      // Handle empty responses
      if (response.status === 204 || response.headers.get('content-length') === '0') {
        return { success: true } as APIResponse<T>;
      }

      const data = await response.json();
      return data;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }

      // Handle network errors, timeouts, etc.
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          throw new ApiError(0, 'Request timeout', undefined, 'Request timed out');
        }
        throw new ApiError(0, 'Network error', undefined, error.message);
      }

      throw new ApiError(0, 'Unknown error', undefined, 'An unknown error occurred');
    }
  }

  async get<T>(endpoint: string, options?: RequestInit): Promise<APIResponse<T>> {
    return this.request<T>(endpoint, { ...options, method: 'GET' });
  }

  async post<T>(
    endpoint: string,
    data?: any,
    options?: RequestInit
  ): Promise<APIResponse<T>> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async put<T>(
    endpoint: string,
    data?: any,
    options?: RequestInit
  ): Promise<APIResponse<T>> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async patch<T>(
    endpoint: string,
    data?: any,
    options?: RequestInit
  ): Promise<APIResponse<T>> {
    return this.request<T>(endpoint, {
      ...options,
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async delete<T>(endpoint: string, options?: RequestInit): Promise<APIResponse<T>> {
    return this.request<T>(endpoint, { ...options, method: 'DELETE' });
  }

  // Getter for baseURL
  get baseURL() {
    return this._baseURL;
  }

  // Get authentication headers
  getAuthHeaders(): Record<string, string> {
    const headers: Record<string, string> = {};
    if (this.apiKey) {
      headers['X-API-Key'] = this.apiKey;
    }
    return headers;
  }
}

