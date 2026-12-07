import { useCallback, useEffect, useRef, useState } from 'react';
import {
  PeerConnectionState,
  RoomMember,
  VoiceState,
  WebRTCService,
} from '../services/webrtcService';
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
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [members, setMembers] = useState<RoomMember[]>([]);
  const [isRoomAdmin, setIsRoomAdmin] = useState(false);
  const [voiceState, setVoiceState] = useState<VoiceState>({
    active: false,
    muted: true,
    remoteConnected: false,
  });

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
      onVoiceStateChange: (nextVoice) => {
        setVoiceState(nextVoice);
      },
      onMembersChange: (nextMembers, adminFlag) => {
        setMembers(nextMembers);
        setIsRoomAdmin(adminFlag);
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

  const hostRoom = useCallback(async (senderName: string) => {
    if (!serviceRef.current) throw new Error('WebRTC not initialized');
    const code = await serviceRef.current.hostRoom(senderName);
    setRoomCode(code);
    return code;
  }, []);

  const joinRoom = useCallback(async (code: string, senderName: string) => {
    if (!serviceRef.current) throw new Error('WebRTC not initialized');
    setRoomCode(code.trim().toUpperCase());
    await serviceRef.current.joinRoom(code, senderName);
  }, []);

  const toggleVoice = useCallback(async () => {
    if (!serviceRef.current) return;
    await serviceRef.current.toggleVoice();
  }, []);

  const stopVoice = useCallback(() => {
    serviceRef.current?.stopVoice();
  }, []);

  const adminMuteMember = useCallback((memberId: string, muted: boolean) => {
    serviceRef.current?.adminMuteMember(memberId, muted);
  }, []);

  const adminKickMember = useCallback((memberId: string) => {
    serviceRef.current?.adminKickMember(memberId);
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
    setRoomCode(null);
    setStatusDetail(null);
    setVoiceState({ active: false, muted: true, remoteConnected: false });
  }, []);

  return {
    connectionState,
    statusDetail,
    e2eeFingerprint,
    connectedPartnerName,
    roomCode,
    members,
    isRoomAdmin,
    voiceState,
    isConnected: connectionState === 'connected',
    hostRoom,
    joinRoom,
    toggleVoice,
    stopVoice,
    adminMuteMember,
    adminKickMember,
    createOffer,
    acceptOffer,
    acceptAnswer,
    sendSyncMessage,
    disconnect,
  };
}
