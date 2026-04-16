'use client';

import { useEffect, useState, useRef } from 'react';
import { API_BASE, getTokens } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';

export function useWebSocket() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [isConnected, setIsConnected] = useState(false);
  const retriesRef = useRef(0);
  const maxRetries = 3;

  useEffect(() => {
    if (!user) return;

    let ws: WebSocket | null = null;
    let reconnectTimeout: NodeJS.Timeout;

    const connect = () => {
      const tokens = getTokens();
      if (!tokens) return;

      // Don't retry indefinitely
      if (retriesRef.current >= maxRetries) return;

      try {
        const configuredBase = process.env.NEXT_PUBLIC_WS_BASE_URL || API_BASE.replace(/\/api\/?$/, '');
        const wsBase = configuredBase.startsWith('ws')
          ? configuredBase
          : configuredBase.replace(/^http/, 'ws');
        const wsUrl = new URL(`${wsBase.replace(/\/$/, '')}/ws/notifications/`);
        wsUrl.searchParams.set('token', tokens.access);
        ws = new WebSocket(wsUrl.toString());

        ws.onopen = () => {
          setIsConnected(true);
          retriesRef.current = 0; // Reset retries on successful connection
        };

        ws.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            const typeMap: Record<string, 'info' | 'success' | 'error'> = {
              'info': 'info',
              'success': 'success', 
              'error': 'error',
              'warning': 'info'
            };
            showToast(data.message, typeMap[data.type] || 'info');
          } catch {
            // Silently ignore parse errors
          }
        };

        ws.onclose = () => {
          setIsConnected(false);
          retriesRef.current++;
          if (retriesRef.current < maxRetries && user) {
            reconnectTimeout = setTimeout(connect, 10000);
          }
        };
        
        ws.onerror = () => {
          // Silently handle — WebSocket server may not be running
        };
      } catch {
        // WebSocket construction failed — server not available
      }
    };

    connect();

    return () => {
      clearTimeout(reconnectTimeout);
      retriesRef.current = maxRetries; // Prevent reconnects during unmount
      if (ws) {
        ws.close();
      }
    };
  }, [user, showToast]);

  return { isConnected };
}

export function WebSocketProvider({ children }: { children: React.ReactNode }) {
  useWebSocket();
  return <>{children}</>;
}
