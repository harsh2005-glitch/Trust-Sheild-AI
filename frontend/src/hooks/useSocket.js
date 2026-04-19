import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from '../context/AuthContext';

/**
 * Custom hook for managing a Socket.IO connection.
 * Automatically joins the correct room based on user role.
 * 
 * @param {Object} handlers - { onScamAlert, onAnalysisResult, onConnect, onDisconnect }
 * @returns {{ connected: boolean, socket: ref }}
 */
const useSocket = ({ onScamAlert, onAnalysisResult, onConnect, onDisconnect } = {}) => {
  const { user } = useAuth();
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);

  // Stable refs so event handlers don't re-register when callbacks change
  const onScamAlertRef       = useRef(onScamAlert);
  const onAnalysisResultRef  = useRef(onAnalysisResult);
  const onConnectRef         = useRef(onConnect);
  const onDisconnectRef      = useRef(onDisconnect);

  useEffect(() => { onScamAlertRef.current      = onScamAlert;      }, [onScamAlert]);
  useEffect(() => { onAnalysisResultRef.current = onAnalysisResult; }, [onAnalysisResult]);
  useEffect(() => { onConnectRef.current        = onConnect;        }, [onConnect]);
  useEffect(() => { onDisconnectRef.current     = onDisconnect;     }, [onDisconnect]);

  useEffect(() => {
    if (!user) return;

    const socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000', {
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log(`✅ Socket connected: ${socket.id}`);
      setConnected(true);
      // Join the correct room immediately on (re)connect
      socket.emit('join', {
        role: user.role,
        userId: user._id,
        name: user.name,
      });
      onConnectRef.current?.();
    });

    socket.on('disconnect', (reason) => {
      console.log(`🔌 Socket disconnected: ${reason}`);
      setConnected(false);
      onDisconnectRef.current?.(reason);
    });

    socket.on('scam_alert', (data) => {
      console.log('🚨 scam_alert received:', data);
      onScamAlertRef.current?.(data);
    });

    socket.on('analysis_result', (data) => {
      console.log('📊 analysis_result received:', data);
      onAnalysisResultRef.current?.(data);
    });

    socket.on('connect_error', (err) => {
      console.error('Socket connect error:', err.message);
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      setConnected(false);
    };
  }, [user?._id]); // only reconnect if user identity changes

  return { connected, socket: socketRef };
};

export default useSocket;
