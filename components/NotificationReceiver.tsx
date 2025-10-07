/**
 * NotificationReceiver Component
 * 
 * This component listens to WebSocket events and displays notifications to the user.
 * It subscribes to multiple topics:
 * - broadcast.* - For shared content (dashboards, etc.)
 * - notification.* - For general notifications
 * - alert.* - For alerts (info, warning, error)
 * 
 * Features:
 * - Auto-dismisses after 10 seconds
 * - Slide-in animation from right
 * - Supports multiple notification types with different icons and colors
 * - Maximum of 5 notifications displayed at once
 * - Positioned at the bottom of the screen
 * 
 * Usage:
 * The component is automatically rendered in the root layout when the user is authenticated.
 * No need to import it manually in other components.
 * 
 * To send notifications, use the BroadcastService:
 * ```typescript
 * import { BroadcastService } from '@/services/broadcastService';
 * import { useWebSocket } from '@/contexts/WebSocketContext';
 * 
 * const { publish } = useWebSocket();
 * 
 * // Send a simple notification
 * BroadcastService.sendNotification(publish, 'Title', 'Message', 'Sender');
 * 
 * // Send an alert
 * BroadcastService.sendAlert(publish, 'Alert Title', 'Alert Message', 'warning');
 * 
 * // Share a dashboard
 * BroadcastService.shareDashboard(publish, dashboardData, 'Sender Name', 'Optional message');
 * ```
 */

import { ThemedText } from '@/components/themed-text';
import { useWebSocket } from '@/contexts/WebSocketContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, StyleSheet, TouchableOpacity, View } from 'react-native';

interface ReceivedNotification {
  id: string;
  type: string;
  sender: string;
  data: any;
  timestamp: string;
  title: string;
  description: string;
}

export function NotificationReceiver() {
  const { events, subscribe, unsubscribe, isConnected } = useWebSocket();
  const colorScheme = useColorScheme();
  const [notifications, setNotifications] = useState<ReceivedNotification[]>([]);
  const processedEventIds = useRef<Set<string>>(new Set());
  const hasSubscribed = useRef(false);

  useEffect(() => {
    if (isConnected && !hasSubscribed.current) {
      hasSubscribed.current = true;
      
      // Subscribe to broadcast topics
      subscribe('broadcast.*');
      subscribe('notification.*');
      subscribe('alert.*');
    } else if (!isConnected && hasSubscribed.current) {
      hasSubscribed.current = false;
    }
  }, [isConnected, subscribe]);

  useEffect(() => {
    return () => {
      if (hasSubscribed.current) {
        unsubscribe('broadcast.*');
        unsubscribe('notification.*');
        unsubscribe('alert.*');
      }
    };
  }, [unsubscribe]);

  useEffect(() => {
    // Process new events
    if (events.length === 0) return;

    const latestEvent = events[0];
    
    // Skip if we've already processed this event
    const eventId = latestEvent.event_id || `${latestEvent.topic}-${latestEvent.timestamp}`;
    if (processedEventIds.current.has(eventId)) {
      return;
    }
    
    // Check if it's a broadcast/notification/alert event
    const topic = latestEvent.topic || '';
    const isBroadcast = topic.startsWith('broadcast.') || topic === 'broadcast';
    const isNotification = topic.startsWith('notification.') || topic === 'notification';
    const isAlert = topic.startsWith('alert.') || topic === 'alert';
    
    if (isBroadcast || isNotification || isAlert) {
      let notificationData = latestEvent.data;
      
      // For broadcast events, check if data has a nested 'data' property with actual content
      if (isBroadcast && notificationData?.data && typeof notificationData.data === 'object' && Object.keys(notificationData.data).length > 0) {
        notificationData = notificationData.data;
      }
      
      if (notificationData) {
        // Mark this event as processed
        processedEventIds.current.add(eventId);
        
        const notifId = notificationData.id || eventId;
        
        let title = 'New Notification';
        let description = '';
        
        if (isBroadcast) {
          title = 'Shared Content Received';
          description = `${notificationData.senderName || notificationData.sender || 'Someone'} shared something with you`;
        } else if (isNotification) {
          title = notificationData.title || 'Notification';
          description = notificationData.message || notificationData.description || '';
        } else if (isAlert) {
          title = notificationData.title || 'Alert';
          description = notificationData.message || '';
        }
        
        const newNotification: ReceivedNotification = {
          id: notifId,
          type: latestEvent.topic.replace(/^(broadcast|notification|alert)\./, ''),
          sender: notificationData.senderName || notificationData.sender || notificationData.source || 'System',
          data: notificationData,
          timestamp: notificationData.timestamp || new Date().toISOString(),
          title,
          description,
        };

        setNotifications(prev => [newNotification, ...prev.slice(0, 4)]); // Keep max 5 notifications
        
        // Auto-dismiss after 10 seconds
        setTimeout(() => {
          handleDismiss(notifId);
        }, 10000);
      }
    }
  }, [events]);

  const handleDismiss = (notificationId: string) => {
    setNotifications(prev => prev.filter(n => n.id !== notificationId));
  };

  if (notifications.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      {notifications.map((notification, index) => (
        <NotificationCard
          key={notification.id}
          notification={notification}
          onDismiss={handleDismiss}
          colorScheme={colorScheme}
          index={index}
        />
      ))}
    </View>
  );
}

interface NotificationCardProps {
  notification: ReceivedNotification;
  onDismiss: (id: string) => void;
  colorScheme: 'light' | 'dark';
  index: number;
}

function NotificationCard({ notification, onDismiss, colorScheme, index }: NotificationCardProps) {
  const slideAnim = useRef(new Animated.Value(Dimensions.get('window').width)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Slide in animation
    Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 65,
        friction: 10,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleDismissWithAnimation = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: Dimensions.get('window').width,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onDismiss(notification.id);
    });
  };

  const getIconName = () => {
    if (notification.type.includes('dashboard') || notification.type.includes('share')) {
      return 'share-social';
    }
    if (notification.type.includes('alert') || notification.type.includes('error')) {
      return 'alert-circle';
    }
    if (notification.type.includes('warning')) {
      return 'warning';
    }
    return 'notifications';
  };

  const getIconColor = () => {
    if (notification.type.includes('alert') || notification.type.includes('error')) {
      return '#FF453A';
    }
    if (notification.type.includes('warning')) {
      return '#FF9500';
    }
    return '#007AFF';
  };

  return (
    <Animated.View
      style={[
        styles.notificationCard,
        {
          backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#fff',
          borderColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5',
          transform: [{ translateX: slideAnim }],
          opacity: opacityAnim,
          marginBottom: index === 0 ? 0 : 8,
        },
      ]}
    >
      <View style={styles.notificationContent}>
        <View style={[styles.iconContainer, { backgroundColor: `${getIconColor()}20` }]}>
          <Ionicons name={getIconName() as any} size={24} color={getIconColor()} />
        </View>
        
        <View style={styles.textContainer}>
          <ThemedText numberOfLines={1} style={styles.notificationTitle}>
            {notification.title}
          </ThemedText>
          <ThemedText numberOfLines={2} style={styles.notificationDescription}>
            {notification.description}
          </ThemedText>
          <View style={styles.metaContainer}>
            <Ionicons name="person-outline" size={12} color="#999" />
            <ThemedText style={styles.metaText}>{notification.sender}</ThemedText>
            <ThemedText style={styles.metaText}>•</ThemedText>
            <Ionicons name="time-outline" size={12} color="#999" />
            <ThemedText style={styles.metaText}>
              {new Date(notification.timestamp).toLocaleTimeString([], { 
                hour: '2-digit', 
                minute: '2-digit' 
              })}
            </ThemedText>
          </View>
        </View>

        <TouchableOpacity onPress={handleDismissWithAnimation} style={styles.closeButton}>
          <Ionicons name="close" size={20} color="#999" />
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 16,
    zIndex: 1000,
    pointerEvents: 'box-none',
  },
  notificationCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  notificationContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textContainer: {
    flex: 1,
    minWidth: 0,
  },
  notificationTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  notificationDescription: {
    fontSize: 13,
    opacity: 0.7,
    marginBottom: 8,
  },
  metaContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 11,
    opacity: 0.6,
  },
  closeButton: {
    padding: 4,
  },
});
