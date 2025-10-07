import { WebSocketStatus } from '@/components/WebSocketStatus';
import { useAuth } from '@/contexts/AuthContext';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { Ionicons } from '@expo/vector-icons';
import type { DrawerContentComponentProps } from '@react-navigation/drawer';
import { DrawerContentScrollView } from '@react-navigation/drawer';
import React from 'react';
import { Alert, StyleSheet, TouchableOpacity, View } from 'react-native';
import { ThemedText } from './themed-text';

interface MenuItem {
  name: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
}

interface MenuGroup {
  label: string;
  items: MenuItem[];
}

const menuGroups: MenuGroup[] = [
  {
    label: 'Overview',
    items: [
      { name: 'index', label: 'Home', icon: 'home-outline' },
      { name: 'dashboards', label: 'Dashboards', icon: 'grid-outline' },
    ],
  },
  {
    label: 'Automation',
    items: [
      { name: 'scenes', label: 'Scenes', icon: 'play-circle-outline' },
    ],
  },
  {
    label: 'Devices & Data',
    items: [
      { name: 'devices', label: 'Devices', icon: 'hardware-chip-outline' },
      { name: 'sensors', label: 'Sensors', icon: 'pulse-outline' },
    ],
  },
  {
    label: 'System',
    items: [
      { name: 'plugins', label: 'Plugins', icon: 'extension-puzzle-outline' },
      { name: 'oauth', label: 'OAuth Accounts', icon: 'key-outline' },
      { name: 'settings', label: 'Settings', icon: 'settings-outline' },
    ],
  },
];

export function CustomDrawerContent(props: DrawerContentComponentProps) {
  const { logout } = useAuth();
  const colorScheme = useColorScheme();
  const { state, navigation } = props;

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: logout,
      },
    ]);
  };

  const isActive = (routeName: string) => {
    const currentRoute = state.routes[state.index];
    return currentRoute.name === routeName;
  };

  return (
    <View style={[styles.container, { backgroundColor: colorScheme === 'dark' ? '#000' : '#fff' }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.headerContent}
          onPress={() => navigation.navigate('index')}
          activeOpacity={0.7}
        >
          <View style={[styles.logoContainer, { backgroundColor: '#007AFF' }]}>
            <Ionicons name="apps" size={20} color="#fff" />
          </View>
          <View style={styles.headerText}>
            <ThemedText style={styles.appName}>Octohome</ThemedText>
            <ThemedText style={styles.appSubtitle}>Control Panel</ThemedText>
          </View>
        </TouchableOpacity>
      </View>

      {/* Menu Content */}
      <DrawerContentScrollView {...props} contentContainerStyle={styles.scrollContent}>
        {menuGroups.map((group, groupIndex) => (
          <View key={group.label} style={styles.menuGroup}>
            <ThemedText style={styles.groupLabel}>{group.label}</ThemedText>
            {group.items.map((item) => {
              const active = isActive(item.name);
              return (
                <TouchableOpacity
                  key={item.name}
                  style={[
                    styles.menuItem,
                    active && [
                      styles.menuItemActive,
                      { backgroundColor: colorScheme === 'dark' ? '#007AFF15' : '#007AFF10' },
                    ],
                  ]}
                  onPress={() => navigation.navigate(item.name)}
                  activeOpacity={0.7}
                >
                  <View style={[
                    styles.iconContainer,
                    active && { backgroundColor: '#007AFF' }
                  ]}>
                    <Ionicons
                      name={item.icon}
                      size={18}
                      color={active ? '#fff' : colorScheme === 'dark' ? '#999' : '#666'}
                    />
                  </View>
                  <ThemedText
                    style={[
                      styles.itemLabel,
                      active && styles.itemLabelActive,
                      { color: active ? '#007AFF' : colorScheme === 'dark' ? '#fff' : '#000' },
                    ]}
                  >
                    {item.label}
                  </ThemedText>
                  {active && (
                    <View style={styles.activeIndicator} />
                  )}
                </TouchableOpacity>
              );
            })}
            {groupIndex < menuGroups.length - 1 && (
              <View
                style={[
                  styles.separator,
                  { backgroundColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' },
                ]}
              />
            )}
          </View>
        ))}
      </DrawerContentScrollView>

      {/* Footer */}
      <View style={[styles.footer, { borderTopColor: colorScheme === 'dark' ? '#2c2c2e' : '#e5e5e5' }]}>
        {/* WebSocket Status */}
        <View style={[styles.statusContainer, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}>
          <WebSocketStatus />
        </View>

        {/* Logout Button */}
        <TouchableOpacity
          style={[styles.logoutButton, { backgroundColor: colorScheme === 'dark' ? '#1c1c1e' : '#f5f5f5' }]}
          onPress={handleLogout}
          activeOpacity={0.7}
        >
          <View style={[styles.logoutIconContainer, { backgroundColor: '#FF453A15' }]}>
            <Ionicons name="log-out-outline" size={18} color="#FF453A" />
          </View>
          <ThemedText style={styles.logoutText}>Logout</ThemedText>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingTop: 50,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoContainer: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  appName: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 0,
  },
  appSubtitle: {
    fontSize: 10,
    opacity: 0.5,
  },
  scrollContent: {
    paddingTop: 2,
    paddingBottom: 8,
  },
  menuGroup: {
    marginBottom: 8,
  },
  groupLabel: {
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    opacity: 0.4,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 4,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    marginHorizontal: 10,
    marginVertical: 1,
    borderRadius: 8,
    gap: 10,
  },
  menuItemActive: {
    borderRadius: 8,
  },
  iconContainer: {
    width: 28,
    height: 28,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  itemLabel: {
    fontSize: 14,
    flex: 1,
  },
  itemLabelActive: {
    fontWeight: '600',
  },
  activeIndicator: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#007AFF',
  },
  separator: {
    height: 1,
    marginHorizontal: 16,
    marginVertical: 6,
    opacity: 0.3,
  },
  footer: {
    borderTopWidth: 1,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 20,
    gap: 6,
  },
  statusContainer: {
    borderRadius: 8,
    padding: 8,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
  },
  logoutIconContainer: {
    width: 28,
    height: 28,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutText: {
    fontSize: 14,
    color: '#FF453A',
    fontWeight: '600',
  },
});

