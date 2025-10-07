/**
 * Broadcast Service
 * Handles sending broadcasts/notifications via WebSocket
 */

export interface BroadcastMessage {
  id: string;
  type: string;
  sender: string;
  senderName: string;
  data: any;
  timestamp: string;
}

export interface DashboardSharePayload {
  senderName: string;
  message?: string;
  dashboard: {
    name: string;
    description?: string;
    icon?: string;
    layout: {
      columns: number;
      rows: number;
    };
    widgets: any[];
  };
}

export class BroadcastService {
  /**
   * Send a broadcast message via WebSocket
   * @param publish - WebSocket publish function
   * @param topic - The topic to publish to (e.g., 'broadcast.dashboard_share')
   * @param data - The data to send
   */
  static sendBroadcast(
    publish: (topic: string, data: Record<string, any>) => void,
    topic: string,
    data: any
  ) {
    const message: BroadcastMessage = {
      id: `broadcast-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type: topic.replace('broadcast.', ''),
      sender: 'mobile-app',
      senderName: 'Octohome Mobile',
      data,
      timestamp: new Date().toISOString(),
    };

    publish(topic, message);
  }

  /**
   * Share a dashboard via broadcast
   * @param publish - WebSocket publish function
   * @param dashboard - Dashboard data to share
   * @param senderName - Name of the sender
   * @param message - Optional message
   */
  static shareDashboard(
    publish: (topic: string, data: Record<string, any>) => void,
    dashboard: {
      name: string;
      description?: string;
      icon?: string;
      layout: { columns: number; rows: number };
      widgets: any[];
    },
    senderName: string = 'Octohome Mobile',
    message?: string
  ) {
    const payload: DashboardSharePayload = {
      senderName,
      message,
      dashboard,
    };

    this.sendBroadcast(publish, 'broadcast.dashboard_share', payload);
  }

  /**
   * Send a notification
   * @param publish - WebSocket publish function
   * @param title - Notification title
   * @param message - Notification message
   * @param sender - Sender name
   */
  static sendNotification(
    publish: (topic: string, data: Record<string, any>) => void,
    title: string,
    message: string,
    sender: string = 'System'
  ) {
    const data = {
      id: `notification-${Date.now()}`,
      title,
      message,
      sender,
      timestamp: new Date().toISOString(),
    };

    publish('notification.info', data);
  }

  /**
   * Send an alert
   * @param publish - WebSocket publish function
   * @param title - Alert title
   * @param message - Alert message
   * @param level - Alert level (info, warning, error)
   */
  static sendAlert(
    publish: (topic: string, data: Record<string, any>) => void,
    title: string,
    message: string,
    level: 'info' | 'warning' | 'error' = 'info'
  ) {
    const data = {
      id: `alert-${Date.now()}`,
      title,
      message,
      level,
      source: 'mobile-app',
      timestamp: new Date().toISOString(),
    };

    publish(`alert.${level}`, data);
  }
}

