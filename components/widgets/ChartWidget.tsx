import { AreaChart } from '@/components/AreaChart';
import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/contexts/AuthContext';
import { useWebSocket } from '@/contexts/WebSocketContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import type { WidgetConfig } from '@/types/dashboard';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

interface ChartWidgetProps {
  config: WidgetConfig;
  title: string;
  width?: number;
  height?: number;
}

interface SensorHistoryEntry {
  id: number;
  sensor_id: number;
  value: string;
  numeric_value: number | null;
  recorded_at: string;
}

export function ChartWidget({ config, title, width, height }: ChartWidgetProps) {
  const { api } = useAuth();
  const { lastMessage } = useWebSocket();
  const colorScheme = useColorScheme();
  const [sensor, setSensor] = useState<any>(null);
  const [history, setHistory] = useState<SensorHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [containerSize, setContainerSize] = useState({ width: width || 300, height: height || 200 });

  useEffect(() => {
    loadSensorData();
  }, [config.sensorId]);

  // Listen for WebSocket updates
  useEffect(() => {
    if (!lastMessage || !config.sensorId) return;

    try {
      const data = JSON.parse(lastMessage.data);
      // Update if this is a sensor update event for our sensor
      if (
        data.event_type === 'sensor.update' &&
        data.data?.id === config.sensorId
      ) {
        setSensor(data.data);
        // Reload history to get latest data
        loadHistory();
      }
    } catch (err) {
      // Ignore parse errors
    }
  }, [lastMessage, config.sensorId]);

  const loadSensorData = async () => {
    if (!api || !config.sensorId) {
      setLoading(false);
      return;
    }

    try {
      // Load sensor info
      const sensorsResponse = await api.sensors.getAll();
      if (sensorsResponse.success && sensorsResponse.data) {
        const foundSensor = sensorsResponse.data.sensors.find(
          (s: any) => s.id === config.sensorId
        );
        if (foundSensor) {
          setSensor(foundSensor);
        }
      }

      // Load history
      await loadHistory();
    } catch (err) {
      console.error('Error loading sensor data:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadHistory = async () => {
    if (!api || !config.sensorId) return;

    try {
      const historyLimit = config.historyLimit || 50;
      const response = await api.sensors.getHistory(config.sensorId, historyLimit);

      if (response.success && response.data) {
        setHistory(response.data.history || []);
      }
    } catch (error) {
      console.error('Failed to load sensor history:', error);
    }
  };

  const formatValue = (value: number): string => {
    if (!sensor?.unit) return value.toFixed(1);

    if (sensor.unit === '°C' || sensor.unit === '°F') {
      return `${value.toFixed(1)}${sensor.unit}`;
    }
    if (sensor.unit === '%') {
      return `${Math.round(value)}%`;
    }
    return `${value.toFixed(1)} ${sensor.unit}`;
  };

  // Prepare chart data
  const chartData = useMemo(() => {
    if (history.length === 0) return [];

    const validData: Array<{ x: number; y: number; label: string }> = [];
    let validIndex = 0;

    // Process in chronological order (reversed)
    for (const entry of history.slice().reverse()) {
      let numValue: number;

      // Use numeric_value if available
      if (entry.numeric_value !== null && entry.numeric_value !== undefined) {
        numValue = entry.numeric_value;
      } else {
        // Try to parse the value
        numValue = parseFloat(entry.value);

        if (isNaN(numValue)) {
          const cleaned = entry.value.replace(/[^\d.-]/g, '');
          numValue = parseFloat(cleaned);
        }
      }

      // Only add if we have a valid, finite number
      if (!isNaN(numValue) && isFinite(numValue)) {
        validData.push({
          x: validIndex++,
          y: numValue,
          label: formatValue(numValue),
        });
      }
    }

    return validData;
  }, [history, sensor]);

  // Calculate current value and trend
  const currentValue = useMemo(() => {
    if (history.length === 0) return null;

    const latest = history[0];
    if (latest.numeric_value !== null && latest.numeric_value !== undefined) {
      return latest.numeric_value;
    }

    const numValue = parseFloat(latest.value);
    return !isNaN(numValue) ? numValue : null;
  }, [history]);

  const trend = useMemo(() => {
    if (history.length < 2 || currentValue === null) return null;

    const previous = history[1];
    let prevValue: number | null = null;

    if (previous.numeric_value !== null && previous.numeric_value !== undefined) {
      prevValue = previous.numeric_value;
    } else {
      const numValue = parseFloat(previous.value);
      prevValue = !isNaN(numValue) ? numValue : null;
    }

    if (prevValue === null) return null;

    if (currentValue > prevValue) return 'up';
    if (currentValue < prevValue) return 'down';
    return 'stable';
  }, [history, currentValue]);

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="small" color="#007AFF" />
      </View>
    );
  }

  if (!sensor || !config.sensorId) {
    return (
      <View style={styles.container}>
        <Ionicons name="warning-outline" size={24} color="#FF453A" />
        <ThemedText style={styles.errorText}>No sensor configured</ThemedText>
      </View>
    );
  }

  if (chartData.length === 0) {
    return (
      <View style={styles.container}>
        <Ionicons name="bar-chart-outline" size={32} color="#999" />
        <ThemedText style={styles.errorText}>No data available</ThemedText>
      </View>
    );
  }

  return (
    <View 
      style={styles.container}
      onLayout={(event) => {
        const { width: w, height: h } = event.nativeEvent.layout;
        setContainerSize({ width: w, height: h });
      }}
    >
      {/* Current Value & Trend */}
      {currentValue !== null && (
        <View style={styles.headerContainer}>
          <View style={styles.valueRow}>
            <ThemedText style={styles.currentValue}>{formatValue(currentValue)}</ThemedText>
            {trend && (
              <Ionicons
                name={
                  trend === 'up'
                    ? 'trending-up'
                    : trend === 'down'
                    ? 'trending-down'
                    : 'remove'
                }
                size={20}
                color={
                  trend === 'up' ? '#34C759' : trend === 'down' ? '#FF453A' : '#999'
                }
              />
            )}
          </View>
        </View>
      )}

      {/* Chart */}
      <View style={styles.chartContainer}>
        <AreaChart
          data={chartData}
          width={containerSize.width - 16}
          height={containerSize.height - (currentValue !== null ? 80 : 40)}
          color={config.chartColor || '#007AFF'}
          strokeWidth={2}
          isDark={colorScheme === 'dark'}
          showGrid={false}
          showLabels={false}
        />
      </View>

      {/* Widget Title */}
      <ThemedText style={styles.widgetTitle} numberOfLines={1}>
        {title}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 8,
  },
  headerContainer: {
    paddingHorizontal: 4,
    paddingBottom: 4,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  currentValue: {
    fontSize: 22,
    fontWeight: '700',
  },
  chartContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  widgetTitle: {
    fontSize: 11,
    fontWeight: '600',
    opacity: 0.7,
    textAlign: 'center',
    paddingTop: 4,
  },
  errorText: {
    fontSize: 11,
    color: '#FF453A',
    marginTop: 4,
    textAlign: 'center',
  },
});

