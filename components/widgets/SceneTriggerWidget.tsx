import { ThemedText } from '@/components/themed-text';
import { useAuth } from '@/contexts/AuthContext';
import { useNotification } from '@/contexts/NotificationContext';
import { useWebSocket } from '@/contexts/WebSocketContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import type { WidgetConfig } from '@/types/dashboard';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, TouchableOpacity, View } from 'react-native';

interface SceneTriggerWidgetProps {
  config: WidgetConfig;
  title: string;
}

export function SceneTriggerWidget({ config, title }: SceneTriggerWidgetProps) {
  const { api } = useAuth();
  const { lastMessage } = useWebSocket();
  const { showSuccess, showError } = useNotification();
  const colorScheme = useColorScheme();
  const [scene, setScene] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [executing, setExecuting] = useState(false);

  useEffect(() => {
    loadScene();
  }, [config.sceneId]);

  // Listen for WebSocket updates
  useEffect(() => {
    if (!lastMessage || !config.sceneId) return;

    try {
      const data = JSON.parse(lastMessage.data);
      // Update if this is a scene update event for our scene
      if (
        data.event_type === 'scene.update' &&
        data.data?.id === config.sceneId
      ) {
        setScene(data.data);
      }
    } catch (err) {
      // Ignore parse errors
    }
  }, [lastMessage, config.sceneId]);

  const loadScene = async () => {
    if (!api || !config.sceneId) {
      setLoading(false);
      return;
    }

    try {
      const response = await api.scenes.getScene(config.sceneId);
      if (response.success && response.data) {
        setScene(response.data);
      }
    } catch (err) {
      console.error('Error loading scene:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleExecute = async () => {
    if (!api || !config.sceneId || executing) return;

    setExecuting(true);
    try {
      const response = await api.scenes.executeScene(config.sceneId);

      if (response.success) {
        showSuccess('Success', 'Scene executed successfully');
      } else {
        showError('Error', response.error || 'Failed to execute scene');
      }
    } catch (err) {
      showError('Error', 'Failed to execute scene');
    } finally {
      setExecuting(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="small" color="#007AFF" />
      </View>
    );
  }

  if (!scene) {
    return (
      <View style={styles.container}>
        <Ionicons name="warning-outline" size={24} color="#FF453A" />
        <ThemedText style={styles.errorText}>
          No scene configured
        </ThemedText>
      </View>
    );
  }

  const isEnabled = scene.enabled;
  const buttonColor = isEnabled ? '#34C759' : '#8E8E93';

  return (
    <TouchableOpacity
      style={[
        styles.container,
        styles.sceneButton,
        {
          backgroundColor: colorScheme === 'dark' ? `${buttonColor}20` : `${buttonColor}15`,
          borderColor: buttonColor,
        },
      ]}
      onPress={handleExecute}
      disabled={executing || !isEnabled}
      activeOpacity={0.7}
    >
      {scene.icon && (
        <ThemedText style={styles.icon}>{scene.icon}</ThemedText>
      )}
      {executing ? (
        <ActivityIndicator size="small" color={buttonColor} />
      ) : (
        <Ionicons name="play-circle" size={32} color={buttonColor} />
      )}
      <ThemedText style={[styles.sceneName, { color: buttonColor }]} numberOfLines={2}>
        {scene.name}
      </ThemedText>
      {!isEnabled && (
        <ThemedText style={styles.disabledText}>Disabled</ThemedText>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 6,
  },
  sceneButton: {
    borderRadius: 10,
    borderWidth: 2,
  },
  icon: {
    fontSize: 28,
    marginBottom: 6,
  },
  sceneName: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 6,
    textAlign: 'center',
  },
  disabledText: {
    fontSize: 9,
    opacity: 0.5,
    marginTop: 3,
  },
  errorText: {
    fontSize: 11,
    color: '#FF453A',
    marginTop: 4,
    textAlign: 'center',
  },
});

