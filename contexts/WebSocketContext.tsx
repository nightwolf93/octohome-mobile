import { useOctohomeWebSocket, UseOctohomeWebSocketReturn } from '@/hooks/useOctohomeWebSocket';
import React, { createContext, ReactNode, useContext } from 'react';
import { useAuth } from './AuthContext';

interface WebSocketContextType extends UseOctohomeWebSocketReturn {}

const WebSocketContext = createContext<WebSocketContextType | undefined>(undefined);

interface WebSocketProviderProps {
  children: ReactNode;
}

export function WebSocketProvider({ children }: WebSocketProviderProps) {
  const { apiKey, apiUrl } = useAuth();
  const webSocket = useOctohomeWebSocket(apiKey, apiUrl);

  return (
    <WebSocketContext.Provider value={webSocket}>
      {children}
    </WebSocketContext.Provider>
  );
}

export function useWebSocket(): WebSocketContextType {
  const context = useContext(WebSocketContext);
  if (context === undefined) {
    throw new Error('useWebSocket must be used within a WebSocketProvider');
  }
  return context;
}

