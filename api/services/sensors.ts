import type { ApiClient } from '../client';
import type { APIResponse, DeviceSensor, SensorsResponse } from '../types';

export interface SensorHistoryEntry {
  id: number;
  sensor_id: number;
  value: string;
  numeric_value: number | null;
  recorded_at: string;
}

export interface SensorHistoryResponse {
  history: SensorHistoryEntry[];
  count: number;
}

export class SensorsService {
  constructor(private client: ApiClient) {}

  /**
   * Get all sensors (without pagination, fetches all)
   */
  async getAll(): Promise<APIResponse<SensorsResponse>> {
    try {
      const response = await this.client.get<any>('/api/v1/sensors?limit=1000');
      
      // Check if the response is already in the expected format (direct API response)
      if (response && typeof response === 'object' && 'sensors' in response && 'count' in response) {
        // Direct API response format - the API returns the data directly
        return {
          success: true,
          data: response as unknown as SensorsResponse,
        };
      }
      
      // Check if it's a standard APIResponse format
      if (response && typeof response === 'object' && 'success' in response) {
        return response as APIResponse<SensorsResponse>;
      }
      
      // Fallback - treat as direct response
      return {
        success: true,
        data: response as unknown as SensorsResponse,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get all sensors with pagination
   */
  async getSensors(page: number = 1, limit: number = 50): Promise<APIResponse<SensorsResponse>> {
    try {
      const response = await this.client.get<any>(`/api/v1/sensors?page=${page}&limit=${limit}`);
      
      if (response && typeof response === 'object' && 'sensors' in response && 'count' in response) {
        return {
          success: true,
          data: response as unknown as SensorsResponse,
        };
      }
      
      if (response && typeof response === 'object' && 'success' in response) {
        return response as APIResponse<SensorsResponse>;
      }
      
      return {
        success: true,
        data: response as unknown as SensorsResponse,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get a specific sensor by ID
   */
  async getSensor(sensorId: number): Promise<APIResponse<DeviceSensor>> {
    try {
      console.log('SensorsService.getSensor: Fetching sensor', sensorId);
      const response = await this.client.get<any>(`/api/v1/sensors/${sensorId}`);
      console.log('SensorsService.getSensor: Raw response', typeof response, 'has id:', 'id' in (response || {}), 'has success:', 'success' in (response || {}));
      
      // Check if the response is already a DeviceSensor object (direct API response)
      if (response && typeof response === 'object' && 'id' in response && 'name' in response) {
        // Direct API response format - the API returns the sensor directly
        console.log('SensorsService.getSensor: Detected direct sensor response, wrapping it');
        const wrapped = {
          success: true,
          data: response as DeviceSensor,
        };
        console.log('SensorsService.getSensor: Wrapped response', wrapped);
        return wrapped;
      }
      
      // Check if it's a standard APIResponse format
      if (response && typeof response === 'object' && 'success' in response) {
        console.log('SensorsService.getSensor: Already wrapped response');
        return response as APIResponse<DeviceSensor>;
      }
      
      // Fallback - treat as direct response
      console.log('SensorsService.getSensor: Fallback - treating as direct response');
      return {
        success: true,
        data: response as DeviceSensor,
      };
    } catch (error) {
      console.error('SensorsService.getSensor: Error', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get sensor history
   */
  async getHistory(sensorId: number, limit: number = 50): Promise<APIResponse<SensorHistoryResponse>> {
    try {
      const response = await this.client.get<any>(`/api/v1/sensors/${sensorId}/history?limit=${limit}`);
      
      // Check if the response is already in the expected format (direct API response)
      if (response && typeof response === 'object' && 'history' in response && 'count' in response) {
        // Direct API response format - the API returns the data directly
        return {
          success: true,
          data: response as unknown as SensorHistoryResponse,
        };
      }
      
      // Check if it's a standard APIResponse format
      if (response && typeof response === 'object' && 'success' in response) {
        return response as APIResponse<SensorHistoryResponse>;
      }
      
      // Fallback - treat as direct response
      return {
        success: true,
        data: response as unknown as SensorHistoryResponse,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get sensor count
   */
  async getSensorCount(): Promise<number> {
    try {
      const response = await this.getSensors(1, 1);
      return response.data?.count || 0;
    } catch {
      return 0;
    }
  }
}

