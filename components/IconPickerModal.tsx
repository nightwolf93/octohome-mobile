import { ThemedText } from '@/components/themed-text';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
    Modal,
    ScrollView,
    StyleSheet,
    TouchableOpacity,
    View,
} from 'react-native';

interface IconPickerModalProps {
  visible: boolean;
  currentIcon?: string;
  useIoniconsIcon?: boolean;
  onClose: () => void;
  onSelectIcon: (icon: string) => void;
}

// Comprehensive icon sets for home automation
const DOMOTIQUE_ICONS = {
  'Lighting': [
    { name: 'bulb', icon: 'bulb-outline' },
    { name: 'bulb-filled', icon: 'bulb' },
    { name: 'flashlight', icon: 'flashlight-outline' },
    { name: 'flashlight-filled', icon: 'flashlight' },
    { name: 'sunny', icon: 'sunny-outline' },
    { name: 'moon', icon: 'moon-outline' },
    { name: 'contrast', icon: 'contrast-outline' },
    { name: 'color-palette', icon: 'color-palette-outline' },
    { name: 'color-fill', icon: 'color-fill-outline' },
    { name: 'partly-sunny', icon: 'partly-sunny-outline' },
  ],
  'Climate': [
    { name: 'thermometer', icon: 'thermometer-outline' },
    { name: 'snow', icon: 'snow-outline' },
    { name: 'flame', icon: 'flame-outline' },
    { name: 'water', icon: 'water-outline' },
    { name: 'cloudy', icon: 'cloudy-outline' },
    { name: 'rainy', icon: 'rainy-outline' },
    { name: 'thunderstorm', icon: 'thunderstorm-outline' },
    { name: 'umbrella', icon: 'umbrella-outline' },
    { name: 'wind', icon: 'leaf-outline' },
  ],
  'Security': [
    { name: 'lock-closed', icon: 'lock-closed-outline' },
    { name: 'lock-open', icon: 'lock-open-outline' },
    { name: 'key', icon: 'key-outline' },
    { name: 'shield', icon: 'shield-outline' },
    { name: 'shield-checkmark', icon: 'shield-checkmark-outline' },
    { name: 'eye', icon: 'eye-outline' },
    { name: 'eye-off', icon: 'eye-off-outline' },
    { name: 'videocam', icon: 'videocam-outline' },
    { name: 'scan', icon: 'scan-outline' },
    { name: 'alarm', icon: 'alarm-outline' },
    { name: 'notifications', icon: 'notifications-outline' },
    { name: 'notifications-off', icon: 'notifications-off-outline' },
    { name: 'finger-print', icon: 'finger-print-outline' },
    { name: 'warning', icon: 'warning-outline' },
    { name: 'alert-circle', icon: 'alert-circle-outline' },
  ],
  'Entertainment': [
    { name: 'musical-notes', icon: 'musical-notes-outline' },
    { name: 'volume-high', icon: 'volume-high-outline' },
    { name: 'volume-medium', icon: 'volume-medium-outline' },
    { name: 'volume-low', icon: 'volume-low-outline' },
    { name: 'volume-mute', icon: 'volume-mute-outline' },
    { name: 'tv', icon: 'tv-outline' },
    { name: 'radio', icon: 'radio-outline' },
    { name: 'headset', icon: 'headset-outline' },
    { name: 'mic', icon: 'mic-outline' },
    { name: 'mic-off', icon: 'mic-off-outline' },
    { name: 'play', icon: 'play-outline' },
    { name: 'pause', icon: 'pause-outline' },
    { name: 'stop', icon: 'stop-outline' },
    { name: 'play-skip-back', icon: 'play-skip-back-outline' },
    { name: 'play-skip-forward', icon: 'play-skip-forward-outline' },
    { name: 'play-back', icon: 'play-back-outline' },
    { name: 'play-forward', icon: 'play-forward-outline' },
    { name: 'shuffle', icon: 'shuffle-outline' },
    { name: 'repeat', icon: 'repeat-outline' },
    { name: 'game-controller', icon: 'game-controller-outline' },
  ],
  'Appliances': [
    { name: 'power', icon: 'power-outline' },
    { name: 'cafe', icon: 'cafe-outline' },
    { name: 'restaurant', icon: 'restaurant-outline' },
    { name: 'wine', icon: 'wine-outline' },
    { name: 'beer', icon: 'beer-outline' },
    { name: 'pizza', icon: 'pizza-outline' },
    { name: 'fast-food', icon: 'fast-food-outline' },
    { name: 'bed', icon: 'bed-outline' },
    { name: 'fitness', icon: 'fitness-outline' },
    { name: 'medkit', icon: 'medkit-outline' },
    { name: 'shirt', icon: 'shirt-outline' },
  ],
  'Doors & Windows': [
    { name: 'enter', icon: 'enter-outline' },
    { name: 'exit', icon: 'exit-outline' },
    { name: 'home', icon: 'home-outline' },
    { name: 'business', icon: 'business-outline' },
    { name: 'storefront', icon: 'storefront-outline' },
    { name: 'car', icon: 'car-outline' },
    { name: 'bicycle', icon: 'bicycle-outline' },
    { name: 'walk', icon: 'walk-outline' },
  ],
  'Energy': [
    { name: 'battery-charging', icon: 'battery-charging-outline' },
    { name: 'battery-full', icon: 'battery-full-outline' },
    { name: 'battery-half', icon: 'battery-half-outline' },
    { name: 'battery-dead', icon: 'battery-dead-outline' },
    { name: 'flash', icon: 'flash-outline' },
    { name: 'flash-off', icon: 'flash-off-outline' },
    { name: 'speedometer', icon: 'speedometer-outline' },
    { name: 'analytics', icon: 'analytics-outline' },
    { name: 'trending-up', icon: 'trending-up-outline' },
    { name: 'trending-down', icon: 'trending-down-outline' },
  ],
  'Controls': [
    { name: 'arrow-up', icon: 'arrow-up-outline' },
    { name: 'arrow-down', icon: 'arrow-down-outline' },
    { name: 'arrow-back', icon: 'arrow-back-outline' },
    { name: 'arrow-forward', icon: 'arrow-forward-outline' },
    { name: 'chevron-back', icon: 'chevron-back-outline' },
    { name: 'chevron-forward', icon: 'chevron-forward-outline' },
    { name: 'chevron-up', icon: 'chevron-up-outline' },
    { name: 'chevron-down', icon: 'chevron-down-outline' },
    { name: 'caret-back', icon: 'caret-back-outline' },
    { name: 'caret-forward', icon: 'caret-forward-outline' },
    { name: 'caret-up', icon: 'caret-up-outline' },
    { name: 'caret-down', icon: 'caret-down-outline' },
    { name: 'add', icon: 'add-outline' },
    { name: 'remove', icon: 'remove-outline' },
    { name: 'add-circle', icon: 'add-circle-outline' },
    { name: 'remove-circle', icon: 'remove-circle-outline' },
    { name: 'close', icon: 'close-outline' },
    { name: 'close-circle', icon: 'close-circle-outline' },
    { name: 'checkmark', icon: 'checkmark-outline' },
    { name: 'checkmark-circle', icon: 'checkmark-circle-outline' },
    { name: 'play-circle', icon: 'play-circle-outline' },
    { name: 'stop-circle', icon: 'stop-circle-outline' },
    { name: 'pause-circle', icon: 'pause-circle-outline' },
    { name: 'refresh', icon: 'refresh-outline' },
    { name: 'sync', icon: 'sync-outline' },
    { name: 'reload', icon: 'reload-outline' },
    { name: 'toggle', icon: 'toggle-outline' },
    { name: 'swap-horizontal', icon: 'swap-horizontal-outline' },
    { name: 'swap-vertical', icon: 'swap-vertical-outline' },
  ],
  'Sensors': [
    { name: 'pulse', icon: 'pulse-outline' },
    { name: 'git-network', icon: 'git-network-outline' },
    { name: 'wifi', icon: 'wifi-outline' },
    { name: 'wifi-off', icon: 'wifi-outline' },
    { name: 'bluetooth', icon: 'bluetooth-outline' },
    { name: 'cellular', icon: 'cellular-outline' },
    { name: 'locate', icon: 'locate-outline' },
    { name: 'compass', icon: 'compass-outline' },
    { name: 'barcode', icon: 'barcode-outline' },
    { name: 'qr-code', icon: 'qr-code-outline' },
  ],
  'Other': [
    { name: 'settings', icon: 'settings-outline' },
    { name: 'cog', icon: 'cog-outline' },
    { name: 'construct', icon: 'construct-outline' },
    { name: 'hammer', icon: 'hammer-outline' },
    { name: 'build', icon: 'build-outline' },
    { name: 'timer', icon: 'timer-outline' },
    { name: 'time', icon: 'time-outline' },
    { name: 'stopwatch', icon: 'stopwatch-outline' },
    { name: 'hourglass', icon: 'hourglass-outline' },
    { name: 'calendar', icon: 'calendar-outline' },
    { name: 'today', icon: 'today-outline' },
    { name: 'flag', icon: 'flag-outline' },
    { name: 'star', icon: 'star-outline' },
    { name: 'star-half', icon: 'star-half-outline' },
    { name: 'heart', icon: 'heart-outline' },
    { name: 'happy', icon: 'happy-outline' },
    { name: 'sad', icon: 'sad-outline' },
    { name: 'paw', icon: 'paw-outline' },
    { name: 'leaf', icon: 'leaf-outline' },
    { name: 'flower', icon: 'flower-outline' },
    { name: 'planet', icon: 'planet-outline' },
    { name: 'rocket', icon: 'rocket-outline' },
    { name: 'gift', icon: 'gift-outline' },
    { name: 'balloon', icon: 'balloon-outline' },
    { name: 'trophy', icon: 'trophy-outline' },
    { name: 'ribbon', icon: 'ribbon-outline' },
  ],
};

export function IconPickerModal({
  visible,
  currentIcon,
  useIoniconsIcon,
  onClose,
  onSelectIcon,
}: IconPickerModalProps) {
  const colorScheme = useColorScheme();
  const [iconCategory, setIconCategory] = useState<string>('Lighting');

  const categories = Object.keys(DOMOTIQUE_ICONS);
  const currentIcons = DOMOTIQUE_ICONS[iconCategory as keyof typeof DOMOTIQUE_ICONS] || [];

  console.log('IconPickerModal render, visible:', visible);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.iconPickerOverlay}>
        <View style={[
          styles.iconPickerContainer,
          { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#fff' }
        ]}>
          {/* Header */}
          <View style={styles.iconPickerHeader}>
            <ThemedText style={styles.iconPickerTitle}>Select Icon</ThemedText>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={28} color={colorScheme === 'dark' ? '#fff' : '#000'} />
            </TouchableOpacity>
          </View>

          {/* Category Tabs */}
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            style={styles.categoryTabs}
          >
            {categories.map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[
                  styles.categoryTab,
                  iconCategory === cat && styles.categoryTabActive,
                  {
                    backgroundColor: iconCategory === cat 
                      ? '#007AFF' 
                      : colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5'
                  }
                ]}
                onPress={() => setIconCategory(cat)}
              >
                <ThemedText style={[
                  styles.categoryTabText,
                  iconCategory === cat && styles.categoryTabTextActive
                ]}>
                  {cat}
                </ThemedText>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {/* Icons Grid */}
          <ScrollView style={styles.iconsGrid}>
            <View style={styles.iconsGridContent}>
              {currentIcons.map((iconData) => (
                <TouchableOpacity
                  key={iconData.name}
                  style={[
                    styles.iconButton,
                    {
                      backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#f5f5f5',
                      borderColor: useIoniconsIcon && currentIcon === iconData.icon 
                        ? '#007AFF' 
                        : 'transparent',
                      borderWidth: 2,
                    }
                  ]}
                  onPress={() => {
                    onSelectIcon(iconData.icon);
                    onClose();
                  }}
                >
                  <Ionicons 
                    name={iconData.icon as any} 
                    size={32} 
                    color={colorScheme === 'dark' ? '#fff' : '#000'} 
                  />
                </TouchableOpacity>
              ))}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  iconPickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  iconPickerContainer: {
    height: '80%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },
  iconPickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#8E8E9320',
  },
  iconPickerTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  categoryTabs: {
    flexGrow: 0,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#8E8E9320',
  },
  categoryTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  categoryTabActive: {
    backgroundColor: '#007AFF',
  },
  categoryTabText: {
    fontSize: 14,
    fontWeight: '500',
  },
  categoryTabTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  iconsGrid: {
    flex: 1,
    paddingHorizontal: 16,
  },
  iconsGridContent: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingVertical: 16,
  },
  iconButton: {
    width: '18%',
    aspectRatio: 1,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
});

