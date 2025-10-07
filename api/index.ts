// Main API client and services exports
export { ApiClient, ApiError } from './client';
export type { ApiClientConfig } from './client';

// Types
export * from './types';

// Services
export { DevicesService } from './services/devices';
export { OAuthService } from './services/oauth';
export { PluginLogsService } from './services/pluginLogs';
export { PluginsService } from './services/plugins';
export { ScenesService } from './services/scenes';
export { SensorsService } from './services/sensors';
export { SystemService } from './services/system';

// Import for internal use
import { ApiClient } from './client';
import { DevicesService } from './services/devices';
import { OAuthService } from './services/oauth';
import { PluginLogsService } from './services/pluginLogs';
import { PluginsService } from './services/plugins';
import { ScenesService } from './services/scenes';
import { SensorsService } from './services/sensors';
import { SystemService } from './services/system';

// API Client Factory
export class OctohomeAPI {
  private apiClient: ApiClient;

  constructor(baseURL: string, apiKey?: string) {
    this.apiClient = new ApiClient({
      baseURL,
      apiKey,
      timeout: 10000,
    });
  }

  // Getters for services
  get system() {
    return new SystemService(this.apiClient);
  }

  get devices() {
    return new DevicesService(this.apiClient);
  }

  get sensors() {
    return new SensorsService(this.apiClient);
  }

  get scenes() {
    return new ScenesService(this.apiClient);
  }

  get plugins() {
    return new PluginsService(this.apiClient);
  }

  get pluginLogs() {
    return new PluginLogsService(this.apiClient);
  }

  get oauth() {
    return new OAuthService(this.apiClient);
  }

  // Direct client access for advanced usage
  get client() {
    return this.apiClient;
  }
}

// Default export factory
export function createAPI(baseURL: string, apiKey?: string): OctohomeAPI {
  return new OctohomeAPI(baseURL, apiKey);
}

// Default instance (can be configured later)
let defaultInstance: OctohomeAPI;

export function getDefaultAPI(): OctohomeAPI {
  if (!defaultInstance) {
    defaultInstance = new OctohomeAPI('http://localhost:8080');
  }
  return defaultInstance;
}

export function configureDefaultAPI(baseURL: string, apiKey?: string): void {
  defaultInstance = new OctohomeAPI(baseURL, apiKey);
}

