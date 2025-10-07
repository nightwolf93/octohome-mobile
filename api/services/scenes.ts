import type { ApiClient } from '../client';
import type { APIResponse, Scene, TriggerHistoryResponse } from '../types';

export interface ScenesListResponse {
  scenes: Scene[];
  count: number;
}

export class ScenesService {
  constructor(private client: ApiClient) {}

  /**
   * Get all scenes
   */
  async getScenes(): Promise<APIResponse<ScenesListResponse>> {
    try {
      const response = await this.client.get<any>('/api/v1/scenes');
      
      // Check if the response is already in the expected format (direct API response)
      if (response && typeof response === 'object' && 'scenes' in response && 'count' in response) {
        // Direct API response format - the API returns the data directly
        return {
          success: true,
          data: response as unknown as ScenesListResponse,
        };
      }
      
      // Check if it's a standard APIResponse format
      if (response && typeof response === 'object' && 'success' in response) {
        return response as APIResponse<ScenesListResponse>;
      }
      
      // Fallback - treat as direct response
      return {
        success: true,
        data: response as unknown as ScenesListResponse,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get a specific scene by ID
   */
  async getScene(sceneId: string): Promise<APIResponse<Scene>> {
    return this.client.get<Scene>(`/api/v1/scenes/${sceneId}`);
  }

  /**
   * Execute a scene
   */
  async executeScene(sceneId: string): Promise<APIResponse> {
    try {
      const response = await this.client.post<any>(`/api/v1/scenes/${sceneId}/execute`);
      
      // L'API retourne { execution: {...}, message: "..." } directement
      if (response && typeof response === 'object' && 'execution' in response) {
        return {
          success: true,
          message: response.message || 'Scene execution started',
          data: response,
        };
      }
      
      // Format APIResponse standard
      if (response && typeof response === 'object' && 'success' in response) {
        return response as APIResponse;
      }
      
      // Fallback
      return {
        success: true,
        message: 'Scene executed',
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Enable a scene
   */
  async enableScene(sceneId: string): Promise<APIResponse> {
    try {
      const response = await this.client.post<any>(`/api/v1/scenes/${sceneId}/enable`);
      
      // L'API retourne { message: "...", scene_id: "..." } directement
      if (response && typeof response === 'object' && 'message' in response) {
        return {
          success: true,
          message: response.message,
          data: response,
        };
      }
      
      if (response && typeof response === 'object' && 'success' in response) {
        return response as APIResponse;
      }
      
      return {
        success: true,
        message: 'Scene enabled',
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Disable a scene
   */
  async disableScene(sceneId: string): Promise<APIResponse> {
    try {
      const response = await this.client.post<any>(`/api/v1/scenes/${sceneId}/disable`);
      
      // L'API retourne { message: "...", scene_id: "..." } directement
      if (response && typeof response === 'object' && 'message' in response) {
        return {
          success: true,
          message: response.message,
          data: response,
        };
      }
      
      if (response && typeof response === 'object' && 'success' in response) {
        return response as APIResponse;
      }
      
      return {
        success: true,
        message: 'Scene disabled',
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Get scene count
   */
  async getSceneCount(): Promise<number> {
    try {
      const response = await this.getScenes();
      return response.data?.count || 0;
    } catch {
      return 0;
    }
  }

  /**
   * Get trigger history
   */
  async getTriggerHistory(sceneId?: string, limit: number = 10, offset: number = 0): Promise<TriggerHistoryResponse> {
    const endpoint = sceneId 
      ? `/api/v1/scenes/${sceneId}/trigger-history?limit=${limit}&offset=${offset}`
      : `/api/v1/scenes/trigger-history?limit=${limit}&offset=${offset}`;
    
    const response = await this.client.get<TriggerHistoryResponse>(endpoint);
    // L'API retourne directement TriggerHistoryResponse sans l'envelopper dans APIResponse
    return response.data || response as any;
  }
}

