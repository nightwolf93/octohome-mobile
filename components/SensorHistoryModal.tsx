import type { SensorHistoryEntry } from '@/api/services/sensors';
import type { DeviceSensor } from '@/api/types';
import { AreaChart } from '@/components/AreaChart';
import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/contexts/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Dimensions, Modal, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';

interface SensorHistoryModalProps {
  visible: boolean;
  sensor: DeviceSensor | null;
  onClose: () => void;
}

export function SensorHistoryModal({ visible, sensor, onClose }: SensorHistoryModalProps) {
  const { api } = useAuth();
  const colorScheme = useColorScheme();
  const [history, setHistory] = useState<SensorHistoryEntry[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (visible && sensor) {
      loadHistory();
    }
  }, [visible, sensor]);

  const loadHistory = async () => {
    if (!sensor || !api) return;

    try {
      setLoading(true);
      const response = await api.sensors.getHistory(sensor.id, 100);

      if (response.success && response.data) {
        setHistory(response.data.history || []);
      }
    } catch (error) {
      console.error('Failed to load sensor history:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatValue = (entry: SensorHistoryEntry): string => {
    if (entry.numeric_value !== null && entry.numeric_value !== undefined) {
      const numValue = entry.numeric_value;

      if (sensor?.unit) {
        if (sensor.unit === '°C' || sensor.unit === '°F') {
          return `${numValue.toFixed(1)}${sensor.unit}`;
        }
        if (sensor.unit === '%') {
          return `${Math.round(numValue)}%`;
        }
        return `${numValue} ${sensor.unit}`;
      }

      return numValue.toString();
    }

    if (sensor?.unit) {
      return `${entry.value} ${sensor.unit}`;
    }

    return entry.value;
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Detect if sensor data is numeric
  const isNumericData = useMemo(() => {
    if (history.length === 0) return false;

    // Check if any entry has numeric_value set (most reliable indicator)
    const hasNumericValue = history.some(entry => 
      entry.numeric_value !== null && entry.numeric_value !== undefined
    );
    
    if (hasNumericValue) return true;

    // If no numeric_value, try to parse values
    // Check more entries for better detection
    const sampleSize = Math.min(20, history.length);
    let numericCount = 0;

    for (let i = 0; i < sampleSize; i++) {
      const entry = history[i];
      
      // Try multiple parsing strategies
      let numValue: number;
      
      // Strategy 1: Direct parseFloat
      numValue = parseFloat(entry.value);
      
      // Strategy 2: Remove common non-numeric characters
      if (isNaN(numValue)) {
        const cleaned = entry.value.replace(/[^\d.-]/g, '');
        numValue = parseFloat(cleaned);
      }
      
      // Strategy 3: Check if it's a percentage
      if (isNaN(numValue) && entry.value.includes('%')) {
        numValue = parseFloat(entry.value.replace('%', ''));
      }
      
      if (!isNaN(numValue) && isFinite(numValue)) {
        numericCount++;
      }
    }

    // Consider numeric if 70% or more entries are numeric (more lenient)
    return numericCount >= sampleSize * 0.7;
  }, [history]);

  // Prepare chart data
  const chartData = useMemo(() => {
    if (!isNumericData) return [];
    
    const validData: Array<{ x: number; y: number; label: string; timestamp: string }> = [];
    let validIndex = 0;
    
    // Process in chronological order (reversed)
    for (const entry of history.slice().reverse()) {
      // Skip invalid string values
      const lowerValue = entry.value.toLowerCase().trim();
      if (lowerValue === 'unknown' || 
          lowerValue === 'unavailable' || 
          lowerValue === 'n/a' || 
          lowerValue === 'null' || 
          lowerValue === 'none' ||
          lowerValue === '' ||
          lowerValue === '-') {
        continue;
      }
      
      let numValue: number;
      
      // Priority 1: Use numeric_value if available
      if (entry.numeric_value !== null && entry.numeric_value !== undefined) {
        numValue = entry.numeric_value;
      } else {
        // Priority 2: Try direct parseFloat
        numValue = parseFloat(entry.value);
        
        // Priority 3: Remove non-numeric characters and try again
        if (isNaN(numValue)) {
          const cleaned = entry.value.replace(/[^\d.-]/g, '');
          numValue = parseFloat(cleaned);
        }
        
        // Priority 4: Check for percentage
        if (isNaN(numValue) && entry.value.includes('%')) {
          numValue = parseFloat(entry.value.replace('%', ''));
        }
      }
      
      // Only add if we have a valid, finite number
      if (!isNaN(numValue) && isFinite(numValue)) {
        validData.push({
          x: validIndex++,
          y: numValue,
          label: formatValue(entry),
          timestamp: formatDate(entry.recorded_at),
        });
      }
    }
    
    return validData;
  }, [history, isNumericData]);

  // Calculate statistics for numeric data
  const statistics = useMemo(() => {
    if (!isNumericData || history.length === 0) return null;

    const values = history
      .filter(entry => {
        // Skip invalid string values
        const lowerValue = entry.value.toLowerCase().trim();
        return !(lowerValue === 'unknown' || 
                 lowerValue === 'unavailable' || 
                 lowerValue === 'n/a' || 
                 lowerValue === 'null' || 
                 lowerValue === 'none' ||
                 lowerValue === '' ||
                 lowerValue === '-');
      })
      .map(entry => {
        // Priority 1: Use numeric_value if available
        if (entry.numeric_value !== null && entry.numeric_value !== undefined) {
          return entry.numeric_value;
        }
        
        // Priority 2: Try to parse the value
        let numValue = parseFloat(entry.value);
        
        if (isNaN(numValue)) {
          const cleaned = entry.value.replace(/[^\d.-]/g, '');
          numValue = parseFloat(cleaned);
        }
        
        if (isNaN(numValue) && entry.value.includes('%')) {
          numValue = parseFloat(entry.value.replace('%', ''));
        }
        
        return numValue;
      })
      .filter(v => !isNaN(v) && isFinite(v));

    if (values.length === 0) return null;

    const min = Math.min(...values);
    const max = Math.max(...values);
    const avg = values.reduce((sum, v) => sum + v, 0) / values.length;
    const latest = values[0];

    return { min, max, avg, latest, count: values.length };
  }, [history, isNumericData]);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: colorScheme === 'dark' ? '#000' : '#fff' }]}>
        {/* Header */}
        <View style={[styles.header, { borderBottomColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' }]}>
          <View style={styles.headerContent}>
            <Ionicons name="stats-chart" size={24} color={colorScheme === 'dark' ? '#fff' : '#000'} />
            <View style={styles.headerText}>
              <ThemedText type="subtitle">Sensor History</ThemedText>
              {sensor && (
                <ThemedText style={styles.sensorName} numberOfLines={1}>
                  {sensor.name}
                </ThemedText>
              )}
            </View>
          </View>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={28} color={colorScheme === 'dark' ? '#fff' : '#000'} />
          </TouchableOpacity>
        </View>

        {/* Content */}
        <ScrollView style={styles.content}>
          {loading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#007AFF" />
              <ThemedText style={styles.loadingText}>Loading history...</ThemedText>
            </View>
          ) : history.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="bar-chart-outline" size={64} color="#999" />
              <ThemedText style={styles.emptyTitle}>No history available</ThemedText>
              <ThemedText style={styles.emptyDescription}>
                No historical data found for this sensor
              </ThemedText>
            </View>
          ) : (
            <>
              {/* Statistics for numeric data */}
              {statistics && (
                <View style={[styles.statsContainer, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
                  <View style={styles.statItem}>
                    <ThemedText style={styles.statLabel}>Latest</ThemedText>
                    <ThemedText style={[styles.statValue, { color: '#007AFF' }]}>
                      {sensor?.unit && (sensor.unit === '°C' || sensor.unit === '°F')
                        ? `${statistics.latest.toFixed(1)}${sensor.unit}`
                        : sensor?.unit === '%'
                        ? `${Math.round(statistics.latest)}%`
                        : sensor?.unit
                        ? `${statistics.latest} ${sensor.unit}`
                        : statistics.latest.toFixed(1)}
                    </ThemedText>
                  </View>
                  <View style={styles.statItem}>
                    <ThemedText style={styles.statLabel}>Average</ThemedText>
                    <ThemedText style={[styles.statValue, { color: '#34C759' }]}>
                      {sensor?.unit && (sensor.unit === '°C' || sensor.unit === '°F')
                        ? `${statistics.avg.toFixed(1)}${sensor.unit}`
                        : sensor?.unit === '%'
                        ? `${Math.round(statistics.avg)}%`
                        : sensor?.unit
                        ? `${statistics.avg.toFixed(1)} ${sensor.unit}`
                        : statistics.avg.toFixed(1)}
                    </ThemedText>
                  </View>
                  <View style={styles.statItem}>
                    <ThemedText style={styles.statLabel}>Min</ThemedText>
                    <ThemedText style={[styles.statValue, { color: '#007AFF' }]}>
                      {sensor?.unit && (sensor.unit === '°C' || sensor.unit === '°F')
                        ? `${statistics.min.toFixed(1)}${sensor.unit}`
                        : sensor?.unit === '%'
                        ? `${Math.round(statistics.min)}%`
                        : sensor?.unit
                        ? `${statistics.min} ${sensor.unit}`
                        : statistics.min.toFixed(1)}
                    </ThemedText>
                  </View>
                  <View style={styles.statItem}>
                    <ThemedText style={styles.statLabel}>Max</ThemedText>
                    <ThemedText style={[styles.statValue, { color: '#FF453A' }]}>
                      {sensor?.unit && (sensor.unit === '°C' || sensor.unit === '°F')
                        ? `${statistics.max.toFixed(1)}${sensor.unit}`
                        : sensor?.unit === '%'
                        ? `${Math.round(statistics.max)}%`
                        : sensor?.unit
                        ? `${statistics.max} ${sensor.unit}`
                        : statistics.max.toFixed(1)}
                    </ThemedText>
                  </View>
                </View>
              )}

              {/* Chart for numeric data */}
              {isNumericData && chartData.length > 0 && (
                <View style={styles.chartContainer}>
                  <ThemedText style={styles.chartTitle}>Historical Trend</ThemedText>
                  <AreaChart
                    data={chartData}
                    width={Dimensions.get('window').width - 40}
                    height={250}
                    color="#007AFF"
                    strokeWidth={2}
                    isDark={colorScheme === 'dark'}
                  />
                </View>
              )}

              {/* History list */}
              <View style={styles.historyListHeader}>
                <ThemedText style={styles.historyListTitle}>
                  {isNumericData ? 'Data Points' : 'History'}
                </ThemedText>
                <ThemedText style={styles.historyListCount}>
                  {history.length} entries
                </ThemedText>
              </View>
              <View style={styles.historyList}>
                {history.map((entry, index) => (
                  <View
                    key={entry.id}
                    style={[
                      styles.historyCard,
                      { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' },
                    ]}
                  >
                    <View style={styles.historyContent}>
                      <View style={styles.valueContainer}>
                        <ThemedText style={styles.historyValue}>{formatValue(entry)}</ThemedText>
                        <ThemedText style={styles.historyDate}>{formatDate(entry.recorded_at)}</ThemedText>
                      </View>
                      {index < history.length - 1 && (
                        <Ionicons
                          name={
                            entry.numeric_value !== null &&
                            history[index + 1].numeric_value !== null &&
                            entry.numeric_value > history[index + 1].numeric_value!
                              ? 'trending-up'
                              : entry.numeric_value !== null &&
                                history[index + 1].numeric_value !== null &&
                                entry.numeric_value < history[index + 1].numeric_value!
                              ? 'trending-down'
                              : 'remove'
                          }
                          size={16}
                          color={
                            entry.numeric_value !== null &&
                            history[index + 1].numeric_value !== null &&
                            entry.numeric_value > history[index + 1].numeric_value!
                              ? '#34C759'
                              : entry.numeric_value !== null &&
                                history[index + 1].numeric_value !== null &&
                                entry.numeric_value < history[index + 1].numeric_value!
                              ? '#FF453A'
                              : '#999'
                          }
                        />
                      )}
                    </View>
                  </View>
                ))}
              </View>
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  headerContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerText: {
    flex: 1,
    minWidth: 0,
  },
  sensorName: {
    fontSize: 12,
    opacity: 0.6,
    marginTop: 2,
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    opacity: 0.6,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    opacity: 0.6,
    textAlign: 'center',
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 12,
    borderRadius: 12,
    marginHorizontal: 16,
    marginTop: 16,
    marginBottom: 8,
    gap: 12,
  },
  statItem: {
    flex: 1,
    minWidth: '45%',
    alignItems: 'center',
    paddingVertical: 8,
  },
  statLabel: {
    fontSize: 11,
    opacity: 0.6,
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  chartContainer: {
    marginTop: 8,
    marginBottom: 16,
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  chartTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
    opacity: 0.8,
  },
  historyListHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 8,
    marginTop: 8,
  },
  historyListTitle: {
    fontSize: 14,
    fontWeight: '600',
    opacity: 0.8,
  },
  historyListCount: {
    fontSize: 12,
    opacity: 0.5,
  },
  historyList: {
    padding: 16,
    gap: 8,
  },
  historyCard: {
    borderRadius: 12,
    padding: 12,
  },
  historyContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  valueContainer: {
    flex: 1,
  },
  historyValue: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  historyDate: {
    fontSize: 12,
    opacity: 0.6,
  },
});
