import type { ApiClient } from '../client';
import type { APIResponse, OAuthAccount, OAuthAccountsFilters, OAuthAccountsResponse, OAuthProvidersResponse, OAuthRefreshLogsFilters, OAuthRefreshLogsResponse, OAuthStats } from '../types';

export class OAuthService {
  constructor(private client: ApiClient) {}

  /**
   * Get all OAuth accounts with optional filtering (Admin)
   */
  async getAllAccounts(
    filters?: OAuthAccountsFilters
  ): Promise<APIResponse<OAuthAccountsResponse>> {
    const params = new URLSearchParams();

    if (filters) {
      if (filters.plugin_id) params.append('plugin_id', filters.plugin_id);
      if (filters.provider_id) params.append('provider_id', filters.provider_id);
      if (filters.user_id) params.append('user_id', filters.user_id);
      if (filters.is_valid !== undefined)
        params.append('is_valid', filters.is_valid.toString());
      if (filters.limit) params.append('limit', filters.limit.toString());
      if (filters.offset) params.append('offset', filters.offset.toString());
    }

    const url = `/api/v1/oauth/admin/accounts${
      params.toString() ? `?${params.toString()}` : ''
    }`;
    return this.client.get<OAuthAccountsResponse>(url);
  }

  /**
   * Get specific OAuth account (Admin)
   */
  async getAccount(
    pluginId: string,
    providerId: string,
    userId: string
  ): Promise<APIResponse<OAuthAccount>> {
    return this.client.get<OAuthAccount>(
      `/api/v1/oauth/admin/accounts/${pluginId}/${providerId}/${userId}`
    );
  }

  /**
   * Delete OAuth account (Admin)
   */
  async deleteAccount(pluginId: string, providerId: string, userId: string): Promise<APIResponse> {
    return this.client.delete(
      `/api/v1/oauth/admin/accounts/${pluginId}/${providerId}/${userId}`
    );
  }

  /**
   * Refresh OAuth tokens for account (Admin)
   */
  async refreshTokens(pluginId: string, providerId: string, userId: string): Promise<APIResponse> {
    return this.client.post(
      `/api/v1/oauth/admin/accounts/${pluginId}/${providerId}/${userId}/refresh`
    );
  }

  /**
   * Invalidate OAuth tokens for account (Admin)
   */
  async invalidateTokens(
    pluginId: string,
    providerId: string,
    userId: string,
    reason?: string
  ): Promise<APIResponse> {
    const body = reason ? { reason } : undefined;
    return this.client.post(
      `/api/v1/oauth/admin/accounts/${pluginId}/${providerId}/${userId}/invalidate`,
      body
    );
  }

  /**
   * Get all OAuth providers with optional filtering (Admin)
   */
  async getAllProviders(
    pluginId?: string,
    isActive?: boolean
  ): Promise<APIResponse<OAuthProvidersResponse>> {
    const params = new URLSearchParams();

    if (pluginId) params.append('plugin_id', pluginId);
    if (isActive !== undefined) params.append('is_active', isActive.toString());

    const url = `/api/v1/oauth/admin/providers${
      params.toString() ? `?${params.toString()}` : ''
    }`;
    return this.client.get<OAuthProvidersResponse>(url);
  }

  /**
   * Get OAuth providers for specific plugin (Admin)
   */
  async getPluginProviders(pluginId: string): Promise<APIResponse<OAuthProvidersResponse>> {
    return this.client.get<OAuthProvidersResponse>(
      `/api/v1/oauth/admin/providers/${pluginId}`
    );
  }

  /**
   * Get OAuth statistics (Admin)
   */
  async getStats(): Promise<APIResponse<OAuthStats>> {
    return this.client.get<OAuthStats>('/api/v1/oauth/admin/stats');
  }

  /**
   * Get OAuth refresh logs with optional filtering (Admin)
   */
  async getRefreshLogs(
    filters?: OAuthRefreshLogsFilters
  ): Promise<APIResponse<OAuthRefreshLogsResponse>> {
    const params = new URLSearchParams();

    if (filters) {
      if (filters.plugin_id) params.append('plugin_id', filters.plugin_id);
      if (filters.provider_id) params.append('provider_id', filters.provider_id);
      if (filters.user_id) params.append('user_id', filters.user_id);
      if (filters.success !== undefined) params.append('success', filters.success.toString());
      if (filters.limit) params.append('limit', filters.limit.toString());
      if (filters.offset) params.append('offset', filters.offset.toString());
    }

    const url = `/api/v1/oauth/admin/refresh-logs${
      params.toString() ? `?${params.toString()}` : ''
    }`;
    return this.client.get<OAuthRefreshLogsResponse>(url);
  }

  /**
   * Get OAuth refresh logs for specific user account (Admin)
   */
  async getUserRefreshLogs(
    pluginId: string,
    providerId: string,
    userId: string,
    limit?: number
  ): Promise<APIResponse<OAuthRefreshLogsResponse>> {
    const params = new URLSearchParams();
    if (limit) params.append('limit', limit.toString());

    const url = `/api/v1/oauth/admin/refresh-logs/${pluginId}/${providerId}/${userId}${
      params.toString() ? `?${params.toString()}` : ''
    }`;
    return this.client.get<OAuthRefreshLogsResponse>(url);
  }
}

