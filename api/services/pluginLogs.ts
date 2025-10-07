import type { ApiClient } from '../client';
import type {
    APIResponse,
    PluginLogsFilters,
    PluginLogsResponse
} from '../types';

export class PluginLogsService {
  constructor(private client: ApiClient) {}

  /**
   * Get plugin logs with optional filtering
   */
  async getLogs(filters?: PluginLogsFilters): Promise<APIResponse<PluginLogsResponse>> {
    const params = new URLSearchParams();
    
    if (filters?.plugin_id) {
      params.append('plugin_id', filters.plugin_id);
    }
    if (filters?.level) {
      params.append('level', filters.level);
    }
    if (filters?.limit !== undefined) {
      params.append('limit', filters.limit.toString());
    }
    if (filters?.offset !== undefined) {
      params.append('offset', filters.offset.toString());
    }
    if (filters?.start_time) {
      params.append('start_time', filters.start_time);
    }
    if (filters?.end_time) {
      params.append('end_time', filters.end_time);
    }

    const url = `/api/v1/plugin-logs${params.toString() ? `?${params.toString()}` : ''}`;
    return this.client.get<PluginLogsResponse>(url);
  }

  /**
   * Get logs for a specific plugin
   */
  async getLogsByPlugin(
    pluginId: string, 
    filters?: Omit<PluginLogsFilters, 'plugin_id'>
  ): Promise<APIResponse<PluginLogsResponse>> {
    const params = new URLSearchParams();
    
    if (filters?.level) {
      params.append('level', filters.level);
    }
    if (filters?.limit !== undefined) {
      params.append('limit', filters.limit.toString());
    }
    if (filters?.offset !== undefined) {
      params.append('offset', filters.offset.toString());
    }

    const url = `/api/v1/plugin-logs/plugins/${pluginId}${params.toString() ? `?${params.toString()}` : ''}`;
    return this.client.get<PluginLogsResponse>(url);
  }

  /**
   * Get recent logs for a plugin (convenience method)
   */
  async getRecentLogs(pluginId: string, limit: number = 100): Promise<APIResponse<PluginLogsResponse>> {
    return this.getLogsByPlugin(pluginId, { limit });
  }

  /**
   * Get error logs for a plugin (convenience method)
   */
  async getErrorLogs(pluginId: string, limit: number = 50): Promise<APIResponse<PluginLogsResponse>> {
    return this.getLogsByPlugin(pluginId, { level: 'error', limit });
  }
}

