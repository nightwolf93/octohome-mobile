import type { ApiClient } from '../client';
import type { APIResponse, PluginInstance, PluginsListResponse } from '../types';

export interface EditableFile {
  path: string;
  name: string;
  description: string;
  schema: string;
}

export interface EditableFilesResponse {
  plugin_id: string;
  editable_files: EditableFile[] | null;
  count: number;
}

export interface FileContentResponse {
  plugin_id: string;
  file_path: string;
  content: string;
  size: number;
}

export class PluginsService {
  constructor(private client: ApiClient) {}

  /**
   * Get all plugins
   */
  async getPlugins(): Promise<APIResponse<PluginsListResponse>> {
    return this.client.get<PluginsListResponse>('/api/v1/plugins');
  }

  /**
   * Get a specific plugin by ID
   */
  async getPlugin(pluginId: string): Promise<APIResponse<PluginInstance>> {
    return this.client.get<PluginInstance>(`/api/v1/plugins/${pluginId}`);
  }

  /**
   * Get plugin count
   */
  async getPluginCount(): Promise<number> {
    try {
      const response = await this.getPlugins();
      return response.data?.count || 0;
    } catch {
      return 0;
    }
  }

  /**
   * Get all plugins (alias for getPlugins for compatibility)
   */
  async getAll(): Promise<APIResponse<PluginsListResponse>> {
    return this.getPlugins();
  }

  /**
   * Start a plugin
   */
  async start(pluginId: string): Promise<APIResponse> {
    return this.client.post(`/api/v1/plugins/${pluginId}/start`);
  }

  /**
   * Stop a plugin
   */
  async stop(pluginId: string): Promise<APIResponse> {
    return this.client.post(`/api/v1/plugins/${pluginId}/stop`);
  }

  /**
   * Restart a plugin
   */
  async restart(pluginId: string): Promise<APIResponse> {
    return this.client.post(`/api/v1/plugins/${pluginId}/restart`);
  }

  /**
   * Reload a plugin
   */
  async reload(pluginId: string): Promise<APIResponse> {
    return this.client.post(`/api/v1/plugins/${pluginId}/reload`);
  }

  /**
   * Uninstall a plugin
   */
  async uninstall(pluginId: string): Promise<APIResponse> {
    return this.client.delete(`/api/v1/plugins/${pluginId}`);
  }

  /**
   * Discover new plugins
   */
  async discover(): Promise<APIResponse<{ count: number; discovered_plugins: string[] }>> {
    return this.client.post<{ count: number; discovered_plugins: string[] }>('/api/v1/plugins/discover');
  }

  /**
   * Get plugin README content
   */
  async getReadme(id: string): Promise<APIResponse<{ plugin_id: string; readme: string }>> {
    return this.client.get<{ plugin_id: string; readme: string }>(`/api/v1/plugins/${id}/readme`);
  }

  /**
   * Get list of editable YAML files for a plugin
   */
  async getEditableFiles(id: string): Promise<APIResponse<EditableFilesResponse>> {
    return this.client.get<EditableFilesResponse>(`/api/v1/plugins/${id}/editable-files`);
  }

  /**
   * Get content of a specific editable YAML file
   */
  async getFileContent(id: string, filepath: string): Promise<APIResponse<FileContentResponse>> {
    return this.client.get<FileContentResponse>(`/api/v1/plugins/${id}/editable-files/${encodeURIComponent(filepath)}`);
  }

  /**
   * Save content to a specific editable YAML file
   */
  async saveFileContent(id: string, filepath: string, content: string): Promise<APIResponse<FileContentResponse>> {
    return this.client.put<FileContentResponse>(
      `/api/v1/plugins/${id}/editable-files/${encodeURIComponent(filepath)}`,
      { content }
    );
  }
}

