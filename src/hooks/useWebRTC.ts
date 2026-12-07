import { useCallback, useEffect, useRef, useState } from 'react';
import { PeerConnectionState, WebRTCService } from '../services/webrtcService';
import { decodeSyncMessage, encodeSyncMessage } from '../services/synchronizationService';
import { SyncMessage } from '../types/christmas';

export function useWebRTC(params: {
  onIncomingSyncMessage: (msg: SyncMessage) => void;
  onPeerConnected: (fingerprint: string | null, partnerName: string) => void;
}) {
  const [connectionState, setConnectionState] = useState<PeerConnectionState>('idle');
  const [statusDetail, setStatusDetail] = useState<string | null>(null);
  const [e2eeFingerprint, setE2eeFingerprint] = useState<string | null>(null);
  const [connectedPartnerName, setConnectedPartnerName] = useState<string | null>(null);

  const callbacksRef = useRef(params);
  callbacksRef.current = params;

  const serviceRef = useRef<WebRTCService | null>(null);

  useEffect(() => {
    const svc = new WebRTCService({
      onStateChange: (state, detail) => {
        setConnectionState(state);
        setStatusDetail(detail ?? null);
      },
      onChannelOpen: (_key, fingerprint, partnerName) => {
        setE2eeFingerprint(fingerprint);
        setConnectedPartnerName(partnerName);
        callbacksRef.current.onPeerConnected(fingerprint, partnerName);
      },
      onChannelClose: () => {
        setConnectionState('disconnected');
      },
      onMessage: async (raw) => {
        const decoded = await decodeSyncMessage(raw, svc.getSharedKey());
        if (decoded) {
          callbacksRef.current.onIncomingSyncMessage(decoded);
        }
      },
    });
    serviceRef.current = svc;
    return () => {
      svc.disconnect();
      serviceRef.current = null;
    };
  }, []);

  const createOffer = useCallback(
    async (args: { senderId: string; senderName: string; roomTitle: string }) => {
      if (!serviceRef.current) throw new Error('WebRTC not initialized');
      return serviceRef.current.createInvitationOffer(args);
    },
    [],
  );

  const acceptOffer = useCallback(
    async (offerCode: string, args: { senderId: string; senderName: string }) => {
      if (!serviceRef.current) throw new Error('WebRTC not initialized');
      const res = await serviceRef.current.acceptOfferAndCreateAnswer(offerCode, args);
      setE2eeFingerprint(res.fingerprint);
      setConnectedPartnerName(res.partnerName);
      return res;
    },
    [],
  );

  const acceptAnswer = useCallback(async (answerCode: string) => {
    if (!serviceRef.current) throw new Error('WebRTC not initialized');
    const res = await serviceRef.current.acceptAnswerCode(answerCode);
    setE2eeFingerprint(res.fingerprint);
    setConnectedPartnerName(res.partnerName);
    return res;
  }, []);

  const sendSyncMessage = useCallback(async (msg: SyncMessage): Promise<boolean> => {
    const svc = serviceRef.current;
    if (!svc || !svc.isChannelOpen()) return false;
    const encoded = await encodeSyncMessage(msg, svc.getSharedKey());
    return svc.sendRaw(encoded);
  }, []);

  const disconnect = useCallback(() => {
    serviceRef.current?.disconnect();
    setE2eeFingerprint(null);
    setConnectedPartnerName(null);
    setStatusDetail(null);
  }, []);

  return {
    connectionState,
    statusDetail,
    e2eeFingerprint,
    connectedPartnerName,
    isConnected: connectionState === 'connected',
    createOffer,
    acceptOffer,
    acceptAnswer,
    sendSyncMessage,
    disconnect,
  };
}
