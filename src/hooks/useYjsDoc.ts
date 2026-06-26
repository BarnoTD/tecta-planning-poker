import { useEffect, useState } from 'react';
import { Doc } from 'yjs';
import { WebrtcProvider } from 'y-webrtc';
import { getRoomIdFromUrl } from '@/lib/room';

interface UseYjsDocReturn {
  doc: Doc | null;
  provider: WebrtcProvider | null;
  roomId: string;
  isConnected: boolean;
}

export default function useYjsDoc(): UseYjsDocReturn {
  const roomId = getRoomIdFromUrl() || 'default-room';
  const [doc, setDoc] = useState<Doc | null>(null);
  const [provider, setProvider] = useState<WebrtcProvider | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const d = new Doc();
    const p = new WebrtcProvider(roomId, d);
    setDoc(d);
    setProvider(p);

    console.log('[Yjs] Connecting to room:', roomId);

    const onStatus = (event: { connected: boolean }): void => {
      console.log('[Yjs] Connection status:', event.connected ? 'connected' : 'disconnected');
      setIsConnected(event.connected);
    };
    p.on('status', onStatus);

    return () => {
      console.log('[Yjs] Cleaning up room:', roomId);
      p.off('status', onStatus);
      p.destroy();
      d.destroy();
      setDoc(null);
      setProvider(null);
      setIsConnected(false);
    };
  }, [roomId]);

  return { doc, provider, roomId, isConnected };
}
