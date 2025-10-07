import type { ApiClient } from '../client';
import type { APIResponse, SystemHealth, SystemInfo, SystemStats, SystemStatus } from '../types';

export class SystemService {
  constructor(private client: ApiClient) {}

  /**
   * Get basic API information and available endpoints
   */
  async getAPIInfo(): Promise<APIResponse<{
    name: string;
    version: string;
    description: string;
    endpoints: Record<string, string>;
    authentication: {
      type: string;
      header: string;
      note: string;
    };
  }>> {
    return this.client.get('/');
  }

  /**
   * Check API health status
   */
  async getHealth(): Promise<APIResponse<SystemHealth>> {
    return this.client.get<SystemHealth>('/api/v1/system/health');
  }

  /**
   * Get detailed system information including runtime stats
   */
  async getInfo(): Promise<APIResponse<SystemInfo>> {
    return this.client.get<SystemInfo>('/api/v1/system/info');
  }

  /**
   * Get system statistics including plugin, timer, and action counts
   */
  async getStats(): Promise<APIResponse<SystemStats>> {
    return this.client.get<SystemStats>('/api/v1/system/stats');
  }

  /**
   * Get overall system status and component health
   */
  async getStatus(): Promise<APIResponse<SystemStatus>> {
    return this.client.get<SystemStatus>('/api/v1/system/status');
  }

  /**
   * Convenience method to check if the system is healthy
   */
  async isHealthy(): Promise<boolean> {
    try {
      const response = await this.getHealth();
      return response.success && response.data?.status === 'healthy';
    } catch {
      return false;
    }
  }
}

