import { useCallback, useEffect, useRef, useState } from 'react';

interface OctohomeEvent {
  type: string;
  topic: string;
  data: Record<string, any>;
  event_id: string;
  timestamp: string;
  plugin_id: string;
}

interface WebSocketStats {
  connected_clients: number;
  event_buffer_size: number;
  events_in_buffer: number;
  status: string;
  subscriptions_by_topic: Record<string, number>;
}

export interface UseOctohomeWebSocketReturn {
  isConnected: boolean;
  connectionStatus: 'connecting' | 'connected' | 'disconnected' | 'error';
  events: OctohomeEvent[];
  subscriptions: Set<string>;
  stats: WebSocketStats | null;
  lastEventTime: Date | null;
  reconnectAttempts: number;
  subscribe: (topic: string) => void;
  unsubscribe: (topic: string) => void;
  publish: (topic: string, data: Record<string, any>) => void;
  clearEvents: () => void;
}

export function useOctohomeWebSocket(
  apiKey: string | null,
  apiUrl: string | null
): UseOctohomeWebSocketReturn {
  const [ws, setWs] = useState<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<
    'connecting' | 'connected' | 'disconnected' | 'error'
  >('disconnected');
  const [events, setEvents] = useState<OctohomeEvent[]>([]);
  const [subscriptions, setSubscriptions] = useState<Set<string>>(new Set());
  const [stats, setStats] = useState<WebSocketStats | null>(null);
  const [lastEventTime, setLastEventTime] = useState<Date | null>(null);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);

  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const heartbeatIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const isManualDisconnect = useRef(false);
  const reconnectAttemptsRef = useRef(0);

  const connect = useCallback(() => {
    if (!apiKey || !apiUrl) {
      console.log('WebSocket: Cannot connect - missing apiKey or apiUrl');
      return;
    }

    console.log('WebSocket: Attempting to connect to', apiUrl);
    setConnectionStatus('connecting');
    reconnectAttemptsRef.current += 1;
    setReconnectAttempts(reconnectAttemptsRef.current);

    try {
      // Convert HTTP/HTTPS URL to WebSocket URL (WS/WSS)
      const wsUrl = apiUrl.replace(/^http/, 'ws');
      // Use the WebSocket API endpoint with API key as query parameter
      console.log('WebSocket: Creating connection to', `${wsUrl}/ws/events`);
      const websocket = new WebSocket(`${wsUrl}/ws/events?api_key=${apiKey}`);

      websocket.onopen = () => {
        console.log('Connected to Octohome WebSocket');
        setIsConnected(true);
        setConnectionStatus('connected');
        setWs(websocket);
        reconnectAttemptsRef.current = 0;
        setReconnectAttempts(0);

        // Setup heartbeat
        if (heartbeatIntervalRef.current) {
          clearInterval(heartbeatIntervalRef.current);
        }
        heartbeatIntervalRef.current = setInterval(() => {
          if (websocket.readyState === WebSocket.OPEN) {
            websocket.send(JSON.stringify({ type: 'ping' }));
          }
        }, 30000); // Ping every 30 seconds
      };

      websocket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);

          switch (message.type) {
            case 'event':
              setEvents((prev) => [message, ...prev.slice(0, 99)]); // Keep last 100 events
              setLastEventTime(new Date());
              break;
            case 'ack':
              console.log('WebSocket ACK:', message);
              break;
            case 'error':
              console.error('WebSocket error message:', message);
              break;
            case 'pong':
              // Heartbeat response - connection is alive
              break;
            default:
              console.log('Unknown WebSocket message type:', message.type);
          }
        } catch (error) {
          console.error('Failed to parse WebSocket message:', error);
        }
      };

      websocket.onclose = (event) => {
        console.log('WebSocket connection closed:', event.code, event.reason, 'Manual:', isManualDisconnect.current);
        setIsConnected(false);
        setWs(null);

        if (heartbeatIntervalRef.current) {
          clearInterval(heartbeatIntervalRef.current);
          heartbeatIntervalRef.current = null;
        }

        if (!isManualDisconnect.current) {
          setConnectionStatus('disconnected');

          // Reconnect with exponential backoff
          const delay = Math.min(1000 * Math.pow(2, reconnectAttemptsRef.current), 30000);
          console.log(`WebSocket: Reconnecting in ${delay}ms (attempt ${reconnectAttemptsRef.current + 1})`);

          if (reconnectTimeoutRef.current) {
            clearTimeout(reconnectTimeoutRef.current);
          }

          reconnectTimeoutRef.current = setTimeout(() => {
            connect();
          }, delay);
        } else {
          console.log('WebSocket: Not reconnecting - manual disconnect');
          setConnectionStatus('disconnected');
        }
      };

      websocket.onerror = (error) => {
        console.error('WebSocket error:', error);
        setConnectionStatus('error');
      };
    } catch (error) {
      console.error('Failed to create WebSocket connection:', error);
      setConnectionStatus('error');
    }
  }, [apiKey, apiUrl]);

  const disconnect = useCallback(() => {
    isManualDisconnect.current = true;

    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }

    if (heartbeatIntervalRef.current) {
      clearInterval(heartbeatIntervalRef.current);
      heartbeatIntervalRef.current = null;
    }

    if (ws) {
      ws.close(1000, 'Manual disconnect');
    }

    setIsConnected(false);
    setConnectionStatus('disconnected');
    setWs(null);
  }, [ws]);

  const subscribe = useCallback(
    (topic: string) => {
      if (ws && isConnected) {
        const message = {
          type: 'subscribe',
          topic: topic,
        };

        ws.send(JSON.stringify(message));
        setSubscriptions((prev) => new Set([...prev, topic]));
        console.log(`Subscribed to topic: ${topic}`);
      }
    },
    [ws, isConnected]
  );

  const unsubscribe = useCallback(
    (topic: string) => {
      if (ws && isConnected) {
        const message = {
          type: 'unsubscribe',
          topic: topic,
        };

        ws.send(JSON.stringify(message));
        setSubscriptions((prev) => {
          const newSet = new Set(prev);
          newSet.delete(topic);
          return newSet;
        });
        console.log(`Unsubscribed from topic: ${topic}`);
      }
    },
    [ws, isConnected]
  );

  const publish = useCallback(
    (topic: string, data: Record<string, any>) => {
      if (ws && isConnected) {
        const message = {
          type: 'publish',
          topic: topic,
          data: data,
        };

        ws.send(JSON.stringify(message));
        console.log(`Published to topic: ${topic}`, data);
      }
    },
    [ws, isConnected]
  );

  const clearEvents = useCallback(() => {
    setEvents([]);
  }, []);

  // Connect when apiKey or apiUrl changes
  useEffect(() => {
    console.log('WebSocket useEffect: apiKey changed:', !!apiKey, 'apiUrl:', apiUrl);
    
    if (apiKey && apiUrl) {
      isManualDisconnect.current = false;
      connect();
    }

    // Cleanup on unmount or when deps change
    return () => {
      console.log('WebSocket useEffect cleanup');
      isManualDisconnect.current = true;
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
      if (heartbeatIntervalRef.current) {
        clearInterval(heartbeatIntervalRef.current);
        heartbeatIntervalRef.current = null;
      }
      if (ws && ws.readyState === WebSocket.OPEN) {
        console.log('WebSocket: Closing connection during cleanup');
        ws.close(1000, 'Component cleanup');
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiKey, apiUrl]);

  // Auto-subscribe to all events when connected
  useEffect(() => {
    if (isConnected && subscriptions.size === 0) {
      subscribe('*'); // Subscribe to all events
    }
  }, [isConnected, subscriptions.size, subscribe]);

  return {
    isConnected,
    connectionStatus,
    events,
    subscriptions,
    stats,
    lastEventTime,
    reconnectAttempts,
    subscribe,
    unsubscribe,
    publish,
    clearEvents,
  };
}

