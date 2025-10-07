import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import type { OctohomeAPI } from '../api';
import { createAPI } from '../api';

interface AuthContextType {
  isAuthenticated: boolean;
  apiKey: string | null;
  apiUrl: string;
  api: OctohomeAPI | null;
  login: (apiKey: string, apiUrl?: string) => Promise<boolean>;
  logout: () => void;
  loading: boolean;
  error: string | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

const DEFAULT_API_URL = 'http://localhost:8080';
const STORAGE_KEYS = {
  API_KEY: 'octohome_api_key',
  API_URL: 'octohome_api_url',
};

export function AuthProvider({ children }: AuthProviderProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [apiUrl, setApiUrl] = useState(DEFAULT_API_URL);
  const [api, setApi] = useState<OctohomeAPI | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Check authentication on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const storedApiKey = await AsyncStorage.getItem(STORAGE_KEYS.API_KEY);
        const storedApiUrl = await AsyncStorage.getItem(STORAGE_KEYS.API_URL);

        if (storedApiKey) {
          const url = storedApiUrl || DEFAULT_API_URL;
          setApiUrl(url);
          const validation = await validateApiKey(storedApiKey, url);
          if (validation.isValid) {
            setApiKey(storedApiKey);
            setIsAuthenticated(true);
            const apiInstance = createAPI(url, storedApiKey);
            setApi(apiInstance);
          } else {
            // Invalid API key, clear storage
            await AsyncStorage.removeItem(STORAGE_KEYS.API_KEY);
            await AsyncStorage.removeItem(STORAGE_KEYS.API_URL);
            console.warn('Stored API key is no longer valid:', validation.error);
          }
        }
      } catch (err) {
        console.error('Error checking authentication:', err);
        setError('Failed to check authentication');
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, []);

  const validateApiKey = async (key: string, url: string): Promise<{ isValid: boolean; error?: string }> => {
    try {
      const testApi = createAPI(url, key);
      const response = await testApi.system.getInfo();
      
      if (response.success) {
        return { isValid: true };
      } else {
        return { isValid: false, error: 'Invalid API key' };
      }
    } catch (err: any) {
      console.error('API key validation failed:', err);
      
      // Analyze error type
      if (err.name === 'AbortError' || err.message?.includes('timeout')) {
        return { isValid: false, error: 'Connection timeout - server unreachable' };
      } else if (err.status === 401 || err.status === 403) {
        return { isValid: false, error: 'Invalid API key' };
      } else if (err.status === 0 || err.message?.includes('Network error')) {
        return { isValid: false, error: 'Server unreachable - check URL and network connection' };
      } else {
        return { isValid: false, error: `Connection failed: ${err.message || 'Unknown error'}` };
      }
    }
  };

  const login = async (newApiKey: string, newApiUrl: string = DEFAULT_API_URL): Promise<boolean> => {
    setLoading(true);
    setError(null);

    try {
      const validation = await validateApiKey(newApiKey, newApiUrl);
      
      if (validation.isValid) {
        // Save to AsyncStorage
        await AsyncStorage.setItem(STORAGE_KEYS.API_KEY, newApiKey);
        await AsyncStorage.setItem(STORAGE_KEYS.API_URL, newApiUrl);
        
        // Update state
        setApiKey(newApiKey);
        setApiUrl(newApiUrl);
        setIsAuthenticated(true);
        
        // Create API instance
        const apiInstance = createAPI(newApiUrl, newApiKey);
        setApi(apiInstance);
        
        return true;
      } else {
        setError(validation.error || 'Authentication failed');
        return false;
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Authentication failed';
      setError(errorMessage);
      return false;
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    // Clear AsyncStorage
    await AsyncStorage.removeItem(STORAGE_KEYS.API_KEY);
    await AsyncStorage.removeItem(STORAGE_KEYS.API_URL);
    
    // Reset state
    setApiKey(null);
    setApiUrl(DEFAULT_API_URL);
    setIsAuthenticated(false);
    setApi(null);
    setError(null);
  };

  const value: AuthContextType = {
    isAuthenticated,
    apiKey,
    apiUrl,
    api,
    login,
    logout,
    loading,
    error,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

