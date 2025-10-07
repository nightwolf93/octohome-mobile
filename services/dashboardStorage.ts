import type { Dashboard, DashboardCreateRequest, DashboardUpdateRequest } from '@/types/dashboard';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@octohome_dashboards';

export class DashboardStorageService {
  private static instance: DashboardStorageService;

  private constructor() {}

  public static getInstance(): DashboardStorageService {
    if (!DashboardStorageService.instance) {
      DashboardStorageService.instance = new DashboardStorageService();
    }
    return DashboardStorageService.instance;
  }

  /**
   * Get all dashboards from AsyncStorage
   */
  public async getDashboards(): Promise<Dashboard[]> {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (!stored) return [];
      
      const dashboards = JSON.parse(stored) as Dashboard[];
      return dashboards.sort((a, b) => 
        new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
      );
    } catch (error) {
      console.error('Failed to load dashboards from AsyncStorage:', error);
      return [];
    }
  }

  /**
   * Get a specific dashboard by ID
   */
  public async getDashboard(id: string): Promise<Dashboard | null> {
    const dashboards = await this.getDashboards();
    return dashboards.find(d => d.id === id) || null;
  }

  /**
   * Create a new dashboard
   */
  public async createDashboard(request: DashboardCreateRequest): Promise<Dashboard> {
    const dashboards = await this.getDashboards();
    
    const newDashboard: Dashboard = {
      id: this.generateId(),
      name: request.name,
      description: request.description || '',
      icon: request.icon || 'home',
      widgets: [],
      layout: request.layout || { columns: 2, rows: 4, gap: 12 },
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    dashboards.push(newDashboard);
    await this.saveDashboards(dashboards);
    
    return newDashboard;
  }

  /**
   * Update an existing dashboard
   */
  public async updateDashboard(id: string, request: DashboardUpdateRequest): Promise<Dashboard | null> {
    const dashboards = await this.getDashboards();
    const index = dashboards.findIndex(d => d.id === id);
    
    if (index === -1) return null;

    const updatedDashboard: Dashboard = {
      ...dashboards[index],
      ...request,
      updated_at: new Date().toISOString(),
    };

    dashboards[index] = updatedDashboard;
    await this.saveDashboards(dashboards);
    
    return updatedDashboard;
  }

  /**
   * Delete a dashboard
   */
  public async deleteDashboard(id: string): Promise<boolean> {
    const dashboards = await this.getDashboards();
    const filteredDashboards = dashboards.filter(d => d.id !== id);
    
    if (filteredDashboards.length === dashboards.length) {
      return false; // Dashboard not found
    }

    await this.saveDashboards(filteredDashboards);
    return true;
  }

  /**
   * Duplicate a dashboard
   */
  public async duplicateDashboard(id: string): Promise<Dashboard | null> {
    const original = await this.getDashboard(id);
    if (!original) return null;

    const duplicated: Dashboard = {
      ...original,
      id: this.generateId(),
      name: `${original.name} (Copy)`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      // Deep copy widgets to avoid reference issues
      widgets: original.widgets.map(widget => ({
        ...widget,
        id: this.generateId(),
      })),
    };

    const dashboards = await this.getDashboards();
    dashboards.push(duplicated);
    await this.saveDashboards(dashboards);
    
    return duplicated;
  }

  /**
   * Get dashboard statistics
   */
  public async getStats(): Promise<{
    totalDashboards: number;
    totalWidgets: number;
    lastUpdated: string | null;
  }> {
    const dashboards = await this.getDashboards();
    const totalWidgets = dashboards.reduce((sum, d) => sum + d.widgets.length, 0);
    const lastUpdated = dashboards.length > 0 
      ? dashboards[0].updated_at // Already sorted by updated_at desc
      : null;

    return {
      totalDashboards: dashboards.length,
      totalWidgets,
      lastUpdated,
    };
  }

  /**
   * Clear all dashboards
   */
  public async clearDashboards(): Promise<void> {
    await AsyncStorage.removeItem(STORAGE_KEY);
  }

  /**
   * Save dashboards to AsyncStorage
   */
  private async saveDashboards(dashboards: Dashboard[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(dashboards));
    } catch (error) {
      console.error('Failed to save dashboards to AsyncStorage:', error);
      throw new Error('Failed to save dashboards');
    }
  }

  /**
   * Generate a unique ID
   */
  private generateId(): string {
    return `dashboard_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}

// Export singleton instance
export const dashboardStorage = DashboardStorageService.getInstance();

