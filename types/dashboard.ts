// Dashboard configuration types

export interface Dashboard {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  widgets: Widget[];
  layout: DashboardLayout;
  created_at: string;
  updated_at: string;
}

export interface DashboardLayout {
  columns: number;
  rows: number;
  gap: number;
}

export interface Widget {
  id: string;
  type: WidgetType;
  title: string;
  position: WidgetPosition;
  size: WidgetSize;
  config: WidgetConfig;
  style?: WidgetStyle;
}

export interface WidgetPosition {
  x: number; // Grid column position (0-based)
  y: number; // Grid row position (0-based)
}

export interface WidgetSize {
  width: number;
  height: number;
}

export interface WidgetStyle {
  backgroundColor?: string;
  textColor?: string;
  borderColor?: string;
  borderRadius?: number;
}

export type WidgetType = 
  | 'sensor-value'
  | 'sensor-chart'
  | 'device-action'
  | 'multi-device-action'
  | 'device-status'
  | 'scene-trigger'
  | 'slider-control'
  | 'system-info'
  | 'clock'
  | 'text';

export interface DeviceGroupAction {
  id: string;
  deviceId: number;
  actionName: string;
  actionParameters?: Record<string, any> | string;
  delay?: number; // Delay in milliseconds before next action
  label?: string; // Optional label for this action
  icon?: string; // Optional icon for this action
  useIoniconsIcon?: boolean; // Whether the icon is an Ionicons icon
}

export interface SliderDeviceAction {
  id: string;
  deviceId: number;
  actionName: string;
  parameterName: string; // The parameter name for this specific device/action
}

export interface WidgetConfig {
  // Sensor widgets
  sensorId?: number;
  chartType?: 'line' | 'bar' | 'area';
  chartColor?: string;
  historyLimit?: number;
  timeRange?: '1h' | '6h' | '24h' | '7d' | '30d';
  compactMode?: boolean;
  
  // Device widgets
  deviceId?: number;
  actionName?: string;
  actionParameters?: Record<string, any> | string;
  
  // Multi-device action widgets
  groupActions?: DeviceGroupAction[];
  executeSequentially?: boolean; // Execute one by one or in parallel
  showProgress?: boolean; // Show progress bar during execution
  
  // Scene widgets
  sceneId?: string;
  
  // Text widgets
  text?: string;
  fontSize?: number;
  textAlign?: 'left' | 'center' | 'right';
  
  // Icon configuration
  displayIcon?: string; // Emoji icon or Ionicons name
  iconColor?: string; // Icon color (hex)
  useIoniconsIcon?: boolean; // Use Ionicons instead of emoji
  
  // Display options
  showDeviceName?: boolean;
  showActionCount?: boolean; // Show action count for multi-device widgets
  
  // Slider control widgets
  sliderMin?: number;
  sliderMax?: number;
  sliderStep?: number;
  sliderDefaultValue?: number;
  sliderParameterName?: string; // Default parameter name (deprecated, use sliderDeviceActions)
  sliderShowValue?: boolean;
  sliderUnit?: string;
  sliderSensorId?: number;
  sliderDeviceActions?: SliderDeviceAction[]; // Multiple devices/actions to control
  sliderOrientation?: 'horizontal' | 'vertical'; // Slider orientation
  sliderShowDeviceInfo?: boolean; // Show device/sensor info below slider
  
  // General
  refreshInterval?: number; // in seconds
  showTitle?: boolean;
  showBorder?: boolean;
}

export interface DashboardCreateRequest {
  name: string;
  description?: string;
  icon?: string;
  layout?: DashboardLayout;
}

export interface DashboardUpdateRequest {
  name?: string;
  description?: string;
  icon?: string;
  layout?: DashboardLayout;
  widgets?: Widget[];
}

