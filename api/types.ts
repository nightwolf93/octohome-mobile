// API Response types
export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

// System types
export interface SystemHealth {
  status: string;
  timestamp: string;
  service: string;
}

export interface SystemInfo {
  [key: string]: any;
}

export interface SystemStats {
  plugins: {
    total: number;
    loaded: number;
    started: number;
  };
  timers: {
    total: number;
    enabled: number;
  };
  actions: {
    total: number;
  };
  scenes: {
    total: number;
    enabled: number;
  };
  devices: {
    total: number;
    online: number;
  };
  sensors: {
    total: number;
  };
  [key: string]: any;
}

export interface SystemStatus {
  [key: string]: any;
}

// Device types
export interface Device {
  id: number;
  name: string;
  type: string;
  brand?: string;
  model?: string;
  location?: string;
  status: string;
  last_seen?: string;
  config?: string;
  is_enabled: boolean;
  external_id?: string;
  plugin_id: string;
  properties?: string;
  created_at: string;
  updated_at: string;
}

export interface DevicesResponse {
  devices: Device[];
  pagination: {
    limit: number;
    page: number;
    pages: number;
    total: number;
  };
}

// Device Actions types
export interface ActionParameter {
  name: string;
  type: 'string' | 'number' | 'boolean' | 'array' | 'object';
  description?: string;
  required?: boolean;
  default?: any;
  min?: number;
  max?: number;
  options?: string[];
  pattern?: string;
}

export interface DeviceAction {
  id: number;
  device_id: number;
  name: string;
  display_name?: string;
  description?: string;
  category?: string;
  parameters?: string; // JSON string containing ActionParameter[]
  is_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface DeviceActionsResponse {
  actions: DeviceAction[];
  count: number;
}

// Sensor types
export interface DeviceSensor {
  id: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
  device_id: number;
  plugin_id: string;
  sensor_key: string;
  name: string;
  type: string;
  value: string;
  numeric_value?: number;
  unit?: string;
  icon?: string;
  category?: string;
  is_visible: boolean;
  device?: Device;
}

export interface SensorsResponse {
  count: number;
  sensors: DeviceSensor[];
  pagination?: {
    limit: number;
    page: number;
    pages: number;
    total: number;
  };
}

// Scene types
export interface Scene {
  id: string;
  name: string;
  description: string;
  icon?: string;
  category: string;
  enabled: boolean;
  state: 'active' | 'inactive' | 'running' | 'paused' | 'error';
  triggers: SceneTrigger[];
  conditions: SceneCondition[];
  actions: SceneAction[];
  variables?: Record<string, any>;
  last_run?: string;
  run_count: number;
  error_count: number;
  last_error?: string;
  created_at: string;
  updated_at: string;
}

export interface SceneTrigger {
  id: number;
  scene_id: string;
  type: 'manual' | 'time' | 'event' | 'device' | 'sensor' | 'sunrise' | 'sunset' | 'webhook' | 'scene' | 'interval';
  config: Record<string, any>;
  enabled: boolean;
  last_fired?: string;
  fire_count: number;
  created_at: string;
  updated_at: string;
}

export interface SceneCondition {
  id: number;
  scene_id: string;
  type: 'time' | 'device' | 'sensor' | 'variable' | 'expression' | 'and' | 'or' | 'not';
  config: Record<string, any>;
  operator?: 'eq' | 'ne' | 'gt' | 'lt' | 'gte' | 'lte' | 'contains' | 'regex';
  enabled: boolean;
  sub_conditions?: SceneCondition[];
  parent_id?: number;
  created_at: string;
  updated_at: string;
}

export interface SceneAction {
  id: number;
  scene_id: string;
  type: 'plugin' | 'device' | 'scene' | 'variable' | 'wait' | 'notify' | 'webhook' | 'conditional' | 'loop' | 'script';
  config: Record<string, any>;
  order: number;
  enabled: boolean;
  timeout?: number;
  retry_count?: number;
  retry_delay?: number;
  on_error?: 'stop' | 'continue' | 'retry';
  created_at: string;
  updated_at: string;
}

export interface SceneTriggerHistory {
  id: number;
  scene_id: string;
  scene_name: string;
  trigger_id: number;
  trigger_type: string;
  fired_at: string;
  success: boolean;
  error_msg?: string;
  execution_id?: string;
  trigger_reason: string;
  trigger_data?: Record<string, any>;
  sensor_id?: number;
  sensor_name?: string;
  sensor_value?: string;
  device_id?: number;
  device_name?: string;
  conditions_met: boolean;
  conditions_msg: string;
  created_at: string;
}

export interface TriggerHistoryResponse {
  history: SceneTriggerHistory[];
  total: number;
  limit: number;
  offset: number;
  scene_id?: string;
}

// Plugin types
export interface PluginInstance {
  manifest: PluginManifest;
  state: number | 'unloaded' | 'loaded' | 'started' | 'stopped' | 'error';
  loaded_at?: string;
  started_at?: string;
  stopped_at?: string;
  last_error?: string;
  file_path: string;
}

export interface PluginsListResponse {
  count: number;
  plugins: PluginInstance[];
}

export interface PluginManifest {
  id: string;
  name: string;
  version: string;
  author: string;
  description: string;
  homepage?: string;
  license: string;
  tags: string[];
  runtime: 'lua' | 'wasm';
  entry_point: string;
  permissions: PluginPermissions;
  dependencies: PluginDependency[];
  min_core_version: string;
  embedded_libraries: EmbeddedLibraryConfig[];
}

export interface PluginPermissions {
  network_access: boolean;
  allowed_hosts: string[];
  database_access: boolean;
  allowed_tables: string[];
  device_access: boolean;
  allowed_devices: string[];
  file_access: boolean;
  allowed_paths: string[];
  system_access: boolean;
  scheduler_access: boolean;
  event_access: boolean;
  storage_access: boolean;
  timer_access: boolean;
  event_bus_access: boolean;
}

export interface PluginDependency {
  name: string;
  version: string;
  optional: boolean;
}

export interface EmbeddedLibraryConfig {
  id: string;
  name: string;
  path: string;
  version: string;
  description: string;
  permissions: string[];
  config: Record<string, any>;
  functions: EmbeddedLibraryFunctionConfig[];
  dependencies: string[];
  load_order: number;
}

export interface EmbeddedLibraryFunctionConfig {
  name: string;
  description: string;
  parameters: string[];
  returns: string[];
  category: string;
}

// Plugin Logs types
export interface PluginLog {
  id: number;
  plugin_id: string;
  level: 'debug' | 'info' | 'warn' | 'error';
  message: string;
  data?: string;
  timestamp: string;
  created_at: string;
}

export interface PluginLogsResponse {
  logs: PluginLog[];
  count: number;
  total_count: number;
  limit: number;
  offset: number;
  filters: {
    plugin_id: string;
    level: string;
    start_time: string;
    end_time: string;
  };
}

export interface PluginLogsFilters {
  plugin_id?: string;
  level?: 'debug' | 'info' | 'warn' | 'error';
  limit?: number;
  offset?: number;
  start_time?: string;
  end_time?: string;
}

// OAuth types
export interface OAuthInitiateRequest {
  user_id: string;
  state_data?: Record<string, any>;
}

export interface OAuthAccount {
  id: number;
  plugin_id: string;
  provider_id: string;
  user_id: string;
  token_type: string;
  expires_at: string;
  is_valid: boolean;
  is_expired: boolean;
  refresh_count: number;
  failure_count: number;
  created_at: string;
  updated_at: string;
}

export interface OAuthAccountsResponse {
  accounts: OAuthAccount[];
  count: number;
  total_count: number;
  limit: number;
  offset: number;
}

export interface OAuthAccountsFilters {
  plugin_id?: string;
  provider_id?: string;
  user_id?: string;
  is_valid?: boolean;
  limit?: number;
  offset?: number;
}

export interface OAuthProvider {
  id: number;
  plugin_id: string;
  provider_id: string;
  callback_function: string;
  refresh_function: string;
  auto_refresh_enabled: boolean;
  refresh_before_expiry: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface OAuthProvidersResponse {
  providers: OAuthProvider[];
  count: number;
}

export interface OAuthStats {
  total_accounts: number;
  valid_accounts: number;
  expired_accounts: number;
  total_providers: number;
  active_providers: number;
  accounts_by_plugin: Array<{
    plugin_id: string;
    count: number;
  }>;
  recent_refresh_attempts: number;
  successful_refresh_attempts: number;
}

export interface OAuthRefreshLog {
  id: number;
  plugin_id: string;
  provider_id: string;
  user_id: string;
  success: boolean;
  error_message?: string;
  refresh_duration_ms: number;
  created_at: string;
}

export interface OAuthRefreshLogsResponse {
  logs: OAuthRefreshLog[];
  count: number;
  total_count: number;
  limit: number;
  offset: number;
}

export interface OAuthRefreshLogsFilters {
  plugin_id?: string;
  provider_id?: string;
  user_id?: string;
  success?: boolean;
  limit?: number;
  offset?: number;
}
