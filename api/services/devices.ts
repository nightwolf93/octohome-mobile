import type { ApiClient } from '../client';
import type { APIResponse, Device, DeviceActionsResponse, DevicesResponse } from '../types';

export interface DeviceFilters {
  plugin_id?: string;
  type?: string;
  brand?: string;
  location?: string;
  status?: string;
  enabled?: boolean;
  include_actions?: boolean;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export class DevicesService {
  constructor(private client: ApiClient) {}

  /**
   * Get all devices with pagination
   */
  async getDevices(page: number = 1, limit: number = 50): Promise<APIResponse<DevicesResponse>> {
    return this.client.get<DevicesResponse>(`/api/v1/devices?page=${page}&limit=${limit}`);
  }

  /**
   * Get all devices with optional filtering
   */
  async getAll(filters?: DeviceFilters): Promise<APIResponse<DevicesResponse>> {
    const params = new URLSearchParams();
    
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          params.append(key, String(value));
        }
      });
    }

    const query = params.toString() ? `?${params.toString()}` : '';
    return this.client.get<DevicesResponse>(`/api/v1/devices${query}`);
  }

  /**
   * Get a specific device by ID
   */
  async getDevice(deviceId: number | string): Promise<APIResponse<Device>> {
    return this.client.get<Device>(`/api/v1/devices/${deviceId}`);
  }

  /**
   * Get a device by ID with optional actions
   */
  async getById(deviceId: number, includeActions?: boolean): Promise<APIResponse<Device>> {
    const params = includeActions ? '?include_actions=true' : '';
    return this.client.get<Device>(`/api/v1/devices/${deviceId}${params}`);
  }

  /**
   * Get device count
   */
  async getDeviceCount(): Promise<number> {
    try {
      const response = await this.getDevices(1, 1);
      return response.data?.pagination?.total || 0;
    } catch {
      return 0;
    }
  }

  /**
   * Rename a device
   */
  async rename(deviceId: number, name: string): Promise<APIResponse<{
    device_id: number;
    old_name: string;
    new_name: string;
  }>> {
    return this.client.put(`/api/v1/devices/${deviceId}/rename`, { name });
  }

  /**
   * Enable a device
   */
  async enable(deviceId: number): Promise<APIResponse> {
    return this.client.put(`/api/v1/devices/${deviceId}/enable`);
  }

  /**
   * Disable a device
   */
  async disable(deviceId: number): Promise<APIResponse> {
    return this.client.put(`/api/v1/devices/${deviceId}/disable`);
  }

  /**
   * Get device actions
   */
  async getActions(deviceId: number): Promise<APIResponse<DeviceActionsResponse>> {
    return this.client.get<DeviceActionsResponse>(`/api/v1/devices/${deviceId}/actions`);
  }

  /**
   * Execute device action by ID
   */
  async executeAction(deviceId: number, actionId: number, parameters?: object): Promise<APIResponse> {
    return this.client.post(`/api/v1/devices/${deviceId}/actions/${actionId}/execute`, { parameters });
  }

  /**
   * Execute device action by name
   */
  async executeActionByName(deviceId: number, actionName: string, parameters?: Record<string, any>): Promise<APIResponse> {
    return this.client.post(`/api/v1/devices/${deviceId}/execute`, { 
      action_name: actionName, 
      parameters 
    });
  }

  /**
   * Delete a device
   */
  async delete(deviceId: number): Promise<APIResponse> {
    return this.client.delete(`/api/v1/devices/${deviceId}`);
  }
}

