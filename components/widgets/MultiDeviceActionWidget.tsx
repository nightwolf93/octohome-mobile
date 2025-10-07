import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/contexts/AuthContext';
import { useNotification } from '@/contexts/NotificationContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import type { DeviceGroupAction, WidgetConfig } from '@/types/dashboard';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Animated, StyleSheet, TouchableOpacity, View } from 'react-native';

interface MultiDeviceActionWidgetProps {
  config: WidgetConfig;
  title: string;
}

interface ExecutionProgress {
  current: number;
  total: number;
  isExecuting: boolean;
  currentActionLabel?: string;
}

export function MultiDeviceActionWidget({ config, title }: MultiDeviceActionWidgetProps) {
  const { api } = useAuth();
  const { showSuccess, showError } = useNotification();
  const colorScheme = useColorScheme();
  const [loading, setLoading] = useState(false);
  const [executionProgress, setExecutionProgress] = useState<ExecutionProgress>({
    current: 0,
    total: 0,
    isExecuting: false,
  });
  const [progressAnim] = useState(new Animated.Value(0));
  const [devices, setDevices] = useState<Record<number, any>>({});
  const [error, setError] = useState<string | null>(null);

  // Load device information for all actions
  useEffect(() => {
    loadDevices();
  }, [config.groupActions]);

  // Animate progress bar
  useEffect(() => {
    if (executionProgress.isExecuting && executionProgress.total > 0) {
      const progress = executionProgress.current / executionProgress.total;
      Animated.timing(progressAnim, {
        toValue: progress,
        duration: 300,
        useNativeDriver: false,
      }).start();
    } else {
      progressAnim.setValue(0);
    }
  }, [executionProgress]);

  const loadDevices = async () => {
    if (!api || !config.groupActions || config.groupActions.length === 0) {
      return;
    }

    try {
      const deviceMap: Record<number, any> = {};
      const uniqueDeviceIds = [...new Set(config.groupActions.map(a => a.deviceId))];

      await Promise.all(
        uniqueDeviceIds.map(async (deviceId) => {
          try {
            const response = await api.devices.getDevice(deviceId);
            if (response.success && response.data) {
              deviceMap[deviceId] = response.data;
            }
          } catch (err) {
            console.error(`Error loading device ${deviceId}:`, err);
          }
        })
      );

      setDevices(deviceMap);
    } catch (err) {
      console.error('Error loading devices:', err);
    }
  };

  const executeGroupActions = async () => {
    if (!api || !config.groupActions || config.groupActions.length === 0) {
      showError('Error', 'No actions configured');
      return;
    }

    setLoading(true);
    setError(null);
    setExecutionProgress({
      current: 0,
      total: config.groupActions.length,
      isExecuting: true,
    });

    try {
      const executeSequentially = config.executeSequentially !== false; // Default true

      if (executeSequentially) {
        // Execute actions one by one
        for (let i = 0; i < config.groupActions.length; i++) {
          const groupAction = config.groupActions[i];
          const device = devices[groupAction.deviceId];

          setExecutionProgress({
            current: i + 1,
            total: config.groupActions.length,
            isExecuting: true,
            currentActionLabel: groupAction.label || device?.name || `Action ${i + 1}`,
          });

          await executeAction(groupAction);

          // Apply delay if specified and not the last action
          if (groupAction.delay && groupAction.delay > 0 && i < config.groupActions.length - 1) {
            await new Promise(resolve => setTimeout(resolve, groupAction.delay));
          }
        }
      } else {
        // Execute all actions in parallel
        await Promise.all(config.groupActions.map(action => executeAction(action)));
        setExecutionProgress(prev => ({
          ...prev,
          current: config.groupActions!.length,
        }));
      }

      // Show completion briefly
      setTimeout(() => {
        setExecutionProgress({
          current: 0,
          total: 0,
          isExecuting: false,
        });
      }, 1000);

      showSuccess('Success', 'All actions executed successfully');
    } catch (err) {
      console.error('Error executing group actions:', err);
      setError(err instanceof Error ? err.message : 'Failed to execute actions');
      showError('Error', 'Failed to execute some actions');
      setExecutionProgress({
        current: 0,
        total: 0,
        isExecuting: false,
      });
    } finally {
      setLoading(false);
    }
  };

  const executeAction = async (groupAction: DeviceGroupAction) => {
    if (!api) return;

    try {
      // Parse parameters if string
      let parameters = {};
      if (groupAction.actionParameters) {
        if (typeof groupAction.actionParameters === 'string') {
          try {
            parameters = JSON.parse(groupAction.actionParameters);
          } catch (err) {
            console.error('Failed to parse action parameters:', err);
          }
        } else {
          parameters = groupAction.actionParameters;
        }
      }

      const response = await api.devices.executeActionByName(
        groupAction.deviceId,
        groupAction.actionName,
        parameters
      );

      if (!response.success) {
        throw new Error(response.error || 'Action execution failed');
      }
    } catch (err) {
      console.error(`Failed to execute action for device ${groupAction.deviceId}:`, err);
      throw err;
    }
  };

  const getDisplayIcon = () => {
    const iconColor = config.iconColor || (colorScheme === 'dark' ? '#fff' : '#000');

    if (config.useIoniconsIcon && config.displayIcon) {
      return (
        <Ionicons 
          name={config.displayIcon as any} 
          size={40} 
          color={iconColor}
        />
      );
    }

    if (config.displayIcon && !config.useIoniconsIcon) {
      return (
        <ThemedText style={[styles.emojiIcon, { color: iconColor }]}>
          {config.displayIcon}
        </ThemedText>
      );
    }

    // Default icon
    return <Ionicons name="git-network-outline" size={40} color={iconColor} />;
  };

  const getDisplayName = () => {
    if (title && title.trim()) {
      return title;
    }
    const actionCount = config.groupActions?.length || 0;
    return `Multi Actions (${actionCount})`;
  };

  if (!config.groupActions || config.groupActions.length === 0) {
    return (
      <View style={styles.container}>
        <Ionicons name="warning-outline" size={32} color="#FF453A" />
        <ThemedText style={styles.errorText}>No actions configured</ThemedText>
      </View>
    );
  }

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={executeGroupActions}
      disabled={loading || executionProgress.isExecuting}
      activeOpacity={0.7}
    >
      {/* Progress bar background */}
      {config.showProgress !== false && executionProgress.isExecuting && (
        <View style={styles.progressContainer}>
          <Animated.View
            style={[
              styles.progressBar,
              {
                width: progressWidth,
                backgroundColor: config.iconColor || '#007AFF',
              },
            ]}
          />
        </View>
      )}

      {/* Error message */}
      {error && (
        <View style={styles.errorBanner}>
          <ThemedText style={styles.errorBannerText}>{error}</ThemedText>
        </View>
      )}

      {/* Main content */}
      <View style={[styles.content, executionProgress.isExecuting && styles.contentExecuting]}>
        {/* Icon */}
        <View style={styles.iconContainer}>
          {loading && !executionProgress.isExecuting ? (
            <ActivityIndicator size="large" color={config.iconColor || '#007AFF'} />
          ) : (
            getDisplayIcon()
          )}
        </View>

        {/* Title */}
        <ThemedText style={styles.title} numberOfLines={2}>
          {getDisplayName()}
        </ThemedText>

        {/* Action count or progress */}
        {config.showActionCount !== false && (
          <View style={styles.statusContainer}>
            {executionProgress.isExecuting ? (
              <>
                <ThemedText style={styles.progressText}>
                  {executionProgress.current}/{executionProgress.total}
                </ThemedText>
                {executionProgress.currentActionLabel && (
                  <ThemedText style={styles.currentActionText} numberOfLines={1}>
                    {executionProgress.currentActionLabel}
                  </ThemedText>
                )}
              </>
            ) : (
              <ThemedText style={styles.actionCount}>
                {config.groupActions.length} action{config.groupActions.length !== 1 ? 's' : ''}
              </ThemedText>
            )}
          </View>
        )}

        {/* Execution indicator */}
        {executionProgress.isExecuting && (
          <View style={styles.executingIndicator}>
            <ActivityIndicator size="small" color={config.iconColor || '#007AFF'} />
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 12,
  },
  progressContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 0,
  },
  progressBar: {
    height: '100%',
    opacity: 0.2,
  },
  errorBanner: {
    position: 'absolute',
    top: 8,
    left: 8,
    right: 8,
    backgroundColor: '#FF453A20',
    padding: 6,
    borderRadius: 6,
    zIndex: 10,
  },
  errorBannerText: {
    color: '#FF453A',
    fontSize: 10,
    textAlign: 'center',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12,
    zIndex: 1,
  },
  contentExecuting: {
    opacity: 1,
  },
  iconContainer: {
    marginBottom: 8,
  },
  emojiIcon: {
    fontSize: 40,
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 4,
  },
  statusContainer: {
    marginTop: 6,
    alignItems: 'center',
  },
  actionCount: {
    fontSize: 11,
    opacity: 0.7,
    textAlign: 'center',
  },
  progressText: {
    fontSize: 12,
    fontWeight: '600',
    opacity: 0.9,
    textAlign: 'center',
  },
  currentActionText: {
    fontSize: 10,
    opacity: 0.6,
    marginTop: 2,
    textAlign: 'center',
  },
  executingIndicator: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
  errorText: {
    fontSize: 11,
    color: '#FF453A',
    marginTop: 8,
    textAlign: 'center',
  },
});

