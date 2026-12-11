import Peer, { DataConnection, MediaConnection } from 'peerjs';
import {
  computeKeyFingerprint,
  deriveSharedE2eeKey,
  exportPublicKeyBase64,
  generateEcdhKeyPair,
  importPublicKeyBase64,
} from '../utils/crypto';
import { decodeSignalingBundle, encodeSignalingBundle, SignalingBundle } from './signalingService';

export type PeerConnectionState =
  | 'idle'
  | 'creating_offer'
  | 'awaiting_answer'
  | 'creating_answer'
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'failed';

export type HolidayAvatarIcon = 'tree' | 'star' | 'snow' | 'gift' | 'bell' | 'candle';

export interface RoomMember {
  id: string;
  name: string;
  avatar: HolidayAvatarIcon;
  isAdmin: boolean;
  micMuted: boolean;
}

export interface VoiceState {
  active: boolean;
  muted: boolean;
  remoteConnected: boolean;
  detail?: string;
}

export interface WebRTCServiceCallbacks {
  onStateChange: (state: PeerConnectionState, detail?: string) => void;
  onMessage: (rawJson: string) => void;
  onChannelOpen: (sharedKey: CryptoKey | null, fingerprint: string | null, partnerName: string) => void;
  onChannelClose: () => void;
  onVoiceStateChange?: (state: VoiceState) => void;
  onMembersChange?: (members: RoomMember[], isAdmin: boolean) => void;
}

function buildIceServers(): RTCIceServer[] {
  const servers: RTCIceServer[] = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
    { urls: 'stun:global.stun.twilio.com:3478' },
  ];
  const rawTurnUrls = (import.meta.env.VITE_TURN_URLS as string | undefined)?.trim();
  if (rawTurnUrls) {
    const urls = rawTurnUrls
      .split(',')
      .map((u) => u.trim())
      .filter(Boolean);
    if (urls.length > 0) {
      const turnEntry: RTCIceServer = { urls };
      const username = (import.meta.env.VITE_TURN_USERNAME as string | undefined)?.trim();
      const credential = (import.meta.env.VITE_TURN_CREDENTIAL as string | undefined)?.trim();
      if (username) turnEntry.username = username;
      if (credential) turnEntry.credential = credential;
      servers.push(turnEntry);
    }
  }
  return servers;
}

const DEFAULT_ICE_SERVERS: RTCIceServer[] = buildIceServers();

const PEER_ID_PREFIX = 'noel-';

function generateRoomCode5(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 5 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
}

const AVATAR_POOL: HolidayAvatarIcon[] = ['tree', 'star', 'snow', 'gift', 'bell', 'candle'];

function pickRandomAvatar(): HolidayAvatarIcon {
  return AVATAR_POOL[Math.floor(Math.random() * AVATAR_POOL.length)];
}

export class WebRTCService {
  private pc: RTCPeerConnection | null = null;
  private dc: RTCDataChannel | null = null;
  private peer: Peer | null = null;
  private peerConn: DataConnection | null = null;
  private hostClients = new Map<string, { conn: DataConnection; member: RoomMember }>();
  private isRoomAdmin = false;
  private localMemberId = `m_${Math.random().toString(36).slice(2, 9)}`;
  private localAvatar: HolidayAvatarIcon = pickRandomAvatar();
  private members: RoomMember[] = [];
  private voiceStream: MediaStream | null = null;
  private voiceCalls = new Map<string, MediaConnection>();
  private voiceAudioEls = new Map<string, HTMLAudioElement>();
  private isVoiceMuted = true;
  private remoteVoiceConnected = false;
  private localSenderName = 'Friend';
  private ecdhPair: CryptoKeyPair | null = null;
  private sharedAesKey: CryptoKey | null = null;
  private keyFingerprint: string | null = null;
  private partnerName = 'Partner';
  private gatheredCandidates: RTCIceCandidateInit[] = [];
  private callbacks: WebRTCServiceCallbacks;

  constructor(callbacks: WebRTCServiceCallbacks) {
    this.callbacks = callbacks;
  }

  public getSharedKey(): CryptoKey | null {
    return this.sharedAesKey;
  }

  public getFingerprint(): string | null {
    return this.keyFingerprint;
  }

  public isChannelOpen(): boolean {
    return (
      this.dc?.readyState === 'open' ||
      Boolean(this.peerConn?.open) ||
      this.hostClients.size > 0
    );
  }

  private broadcastMembersList(): void {
    if (!this.isRoomAdmin) return;
    const list: RoomMember[] = [
      {
        id: this.localMemberId,
        name: this.localSenderName,
        avatar: this.localAvatar,
        isAdmin: true,
        micMuted: !this.voiceStream || this.isVoiceMuted,
      },
      ...Array.from(this.hostClients.values()).map((c) => c.member),
    ];
    this.members = list;
    this.callbacks.onMembersChange?.(list, true);
    const payload = JSON.stringify({ __noelMembers: list });
    this.hostClients.forEach(({ conn }) => {
      if (conn.open) {
        try {
          conn.send(payload);
        } catch {
          // Ignore
        }
      }
    });
  }

  public adminMuteMember(memberId: string, muted: boolean): void {
    if (!this.isRoomAdmin) return;
    const entry = this.hostClients.get(memberId);
    if (!entry) return;
    entry.member.micMuted = muted;
    if (entry.conn.open) {
      try {
        entry.conn.send(JSON.stringify({ __noelControl: 'mute_mic', muted }));
      } catch {
        // Ignore
      }
    }
    this.broadcastMembersList();
  }

  public adminKickMember(memberId: string): void {
    if (!this.isRoomAdmin) return;
    const entry = this.hostClients.get(memberId);
    if (!entry) return;
    if (entry.conn.open) {
      try {
        entry.conn.send(JSON.stringify({ __noelControl: 'kick' }));
      } catch {
        // Ignore
      }
    }
    if (entry.conn.peer) {
      this.cleanupVoicePeer(entry.conn.peer);
    }
    window.setTimeout(() => {
      try {
        entry.conn.close();
      } catch {
        // Ignore
      }
    }, 120);
    this.hostClients.delete(memberId);
    this.broadcastMembersList();
  }

  private cleanupVoicePeer(peerKey: string): void {
    const call = this.voiceCalls.get(peerKey);
    if (call) {
      this.voiceCalls.delete(peerKey);
      try {
        call.close();
      } catch {
        // Ignore
      }
    }
    const audioEl = this.voiceAudioEls.get(peerKey);
    if (audioEl) {
      audioEl.pause();
      audioEl.srcObject = null;
      audioEl.remove();
      this.voiceAudioEls.delete(peerKey);
    }
    this.remoteVoiceConnected = this.voiceAudioEls.size > 0;
    this.emitVoiceState();
  }

  private emitVoiceState(detail?: string): void {
    this.callbacks.onVoiceStateChange?.({
      active: Boolean(this.voiceStream),
      muted: this.isVoiceMuted,
      remoteConnected: this.remoteVoiceConnected,
      detail,
    });
  }

  private attachVoiceCall(call: MediaConnection): void {
    if (!call) return;
    const peerKey = call.peer || `voice_${Math.random().toString(36).slice(2, 7)}`;
    const prev = this.voiceCalls.get(peerKey);
    if (prev && prev !== call) {
      try {
        prev.close();
      } catch {
        // Ignore
      }
    }
    this.voiceCalls.set(peerKey, call);

    call.on('stream', (remoteStream) => {
      if (!remoteStream || remoteStream.getAudioTracks().length === 0) return;
      let audioEl = this.voiceAudioEls.get(peerKey);
      if (!audioEl) {
        audioEl = document.createElement('audio');
        audioEl.autoplay = true;
        audioEl.setAttribute('playsinline', 'true');
        audioEl.volume = 1.0;
        audioEl.style.display = 'none';
        document.body.appendChild(audioEl);
        this.voiceAudioEls.set(peerKey, audioEl);
      }
      audioEl.srcObject = remoteStream;
      audioEl.play().catch(() => {});
      this.remoteVoiceConnected = true;
      this.emitVoiceState('Partner voice connected');
    });

    call.on('close', () => {
      const audioEl = this.voiceAudioEls.get(peerKey);
      if (audioEl) {
        audioEl.pause();
        audioEl.srcObject = null;
        audioEl.remove();
        this.voiceAudioEls.delete(peerKey);
      }
      if (this.voiceCalls.get(peerKey) === call) {
        this.voiceCalls.delete(peerKey);
      }
      this.remoteVoiceConnected = this.voiceAudioEls.size > 0;
      this.emitVoiceState();
    });

    call.on('error', () => {
      this.remoteVoiceConnected = this.voiceAudioEls.size > 0;
      this.emitVoiceState('Voice call error');
    });
  }

  private callPeerWithVoice(remotePeerId: string): void {
    if (!this.peer || !this.voiceStream || !remotePeerId) return;
    const call = this.peer.call(remotePeerId, this.voiceStream);
    this.attachVoiceCall(call);
  }

  public async toggleVoice(): Promise<void> {
    if ((!this.peerConn?.open && this.hostClients.size === 0) || !this.peer) {
      this.emitVoiceState('Connect to a room first to use live voice chat');
      return;
    }

    if (!this.voiceStream) {
      try {
        this.emitVoiceState('Requesting microphone access...');
        this.voiceStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        this.isVoiceMuted = false;
        this.emitVoiceState('Voice chat connected');

        if (this.peerConn?.peer) {
          this.callPeerWithVoice(this.peerConn.peer);
        } else if (this.isRoomAdmin) {
          this.hostClients.forEach(({ conn }) => {
            if (conn.open && conn.peer) {
              this.callPeerWithVoice(conn.peer);
            }
          });
        }
        this.notifyMicState(false);
      } catch {
        this.voiceStream = null;
        this.isVoiceMuted = true;
        this.emitVoiceState('Microphone permission required for voice');
      }
    } else {
      this.isVoiceMuted = !this.isVoiceMuted;
      this.voiceStream.getAudioTracks().forEach((t) => {
        t.enabled = !this.isVoiceMuted;
      });
      this.emitVoiceState(this.isVoiceMuted ? 'Microphone muted' : 'Microphone unmuted');
      this.notifyMicState(this.isVoiceMuted);
    }
  }

  private notifyMicState(muted: boolean): void {
    if (this.isRoomAdmin) {
      this.broadcastMembersList();
    } else if (this.peerConn?.open) {
      try {
        this.peerConn.send(JSON.stringify({ __noelMicState: { id: this.localMemberId, muted } }));
      } catch {
        // Ignore
      }
    }
  }

  public stopVoice(): void {
    if (this.voiceStream) {
      this.voiceStream.getTracks().forEach((t) => t.stop());
      this.voiceStream = null;
    }
    this.voiceCalls.forEach((call) => {
      try {
        call.close();
      } catch {
        // Ignore
      }
    });
    this.voiceCalls.clear();
    this.voiceAudioEls.forEach((el) => {
      el.pause();
      el.srcObject = null;
      el.remove();
    });
    this.voiceAudioEls.clear();
    this.isVoiceMuted = true;
    this.remoteVoiceConnected = false;
    this.emitVoiceState();
  }

  private getPeerOptions() {
    return {
      config: {
        iceServers: DEFAULT_ICE_SERVERS,
        iceCandidatePoolSize: 10,
        iceTransportPolicy: 'all' as RTCIceTransportPolicy,
      },
    };
  }

  private attachPeerDataConnection(conn: DataConnection, asHost: boolean): void {
    if (!asHost) {
      this.peerConn = conn;
    }
    let opened = false;
    const clientKey = conn.peer || `guest_${Math.random().toString(36).slice(2, 8)}`;

    const handleOpen = () => {
      if (opened) return;
      opened = true;
      this.sharedAesKey = null;
      this.keyFingerprint = null;
      if (asHost) {
        this.hostClients.set(clientKey, {
          conn,
          member: {
            id: clientKey,
            name: 'Guest',
            avatar: pickRandomAvatar(),
            isAdmin: false,
            micMuted: true,
          },
        });
        this.broadcastMembersList();
        if (this.voiceStream && conn.peer && !this.voiceCalls.has(conn.peer)) {
          this.callPeerWithVoice(conn.peer);
        }
      } else {
        try {
          conn.send(
            JSON.stringify({
              __noelHello: true,
              senderId: this.localMemberId,
              senderName: this.localSenderName,
              avatar: this.localAvatar,
            }),
          );
        } catch {
          // Ignore
        }
      }
      this.callbacks.onStateChange('connected');
      this.callbacks.onChannelOpen(null, null, this.partnerName);
    };

    if (conn.open) {
      handleOpen();
    } else {
      conn.on('open', handleOpen);
    }

    conn.on('data', (data) => {
      if (typeof data !== 'string') return;
      try {
        const parsed = JSON.parse(data) as {
          __noelHello?: boolean;
          __noelMembers?: RoomMember[];
          __noelControl?: 'mute_mic' | 'kick';
          __noelMicState?: { id: string; muted: boolean };
          muted?: boolean;
          senderId?: string;
          senderName?: string;
          avatar?: HolidayAvatarIcon;
        };

        if (parsed.__noelHello && asHost) {
          const entry = this.hostClients.get(clientKey);
          if (entry) {
            entry.member.name = parsed.senderName || 'Guest';
            if (parsed.avatar) entry.member.avatar = parsed.avatar;
            this.partnerName =
              this.hostClients.size > 1
                ? `${this.hostClients.size} Friends`
                : entry.member.name;
            this.broadcastMembersList();
            this.callbacks.onChannelOpen(null, null, this.partnerName);
          }
          return;
        }

        if (parsed.__noelMicState && asHost) {
          const entry = this.hostClients.get(clientKey);
          if (entry) {
            entry.member.micMuted = Boolean(parsed.__noelMicState.muted);
            this.broadcastMembersList();
          }
          return;
        }

        if (parsed.__noelMembers && !asHost) {
          this.members = parsed.__noelMembers;
          const others = this.members.filter((m) => m.id !== this.localMemberId);
          this.partnerName =
            others.length > 1
              ? `${others.length} Friends`
              : others[0]?.name || 'Host';
          this.callbacks.onMembersChange?.(this.members, false);
          return;
        }

        if (parsed.__noelControl === 'mute_mic' && !asHost) {
          const nextMuted = Boolean(parsed.muted);
          this.isVoiceMuted = nextMuted;
          if (this.voiceStream) {
            this.voiceStream.getAudioTracks().forEach((t) => {
              t.enabled = !nextMuted;
            });
          }
          this.emitVoiceState(nextMuted ? 'Muted by room host' : 'Unmuted by room host');
          this.notifyMicState(nextMuted);
          return;
        }

        if (parsed.__noelControl === 'kick' && !asHost) {
          this.closeConnectionOnly();
          this.callbacks.onStateChange('disconnected', 'You were removed from the room by the host.');
          this.callbacks.onChannelClose();
          return;
        }
      } catch {
        // Regular sync message
      }

      if (asHost) {
        // Relay sync message to other guests in multi-user room
        this.hostClients.forEach((other, key) => {
          if (key !== clientKey && other.conn.open) {
            try {
              other.conn.send(data);
            } catch {
              // Ignore
            }
          }
        });
      }
      this.callbacks.onMessage(data);
    });

    conn.on('close', () => {
      if (asHost) {
        this.hostClients.delete(clientKey);
        if (conn.peer) {
          this.cleanupVoicePeer(conn.peer);
        }
        this.broadcastMembersList();
        if (this.hostClients.size === 0) {
          this.stopVoice();
          this.callbacks.onStateChange('awaiting_answer', 'Waiting for friends to join...');
        }
      } else {
        if (this.peerConn === conn) {
          this.peerConn = null;
        }
        this.stopVoice();
        this.callbacks.onStateChange('disconnected', 'Disconnected from room.');
        this.callbacks.onChannelClose();
      }
    });

    conn.on('error', () => {
      if (!asHost) {
        this.callbacks.onStateChange('failed', 'Peer connection error occurred.');
      }
    });
  }

  public hostRoom(senderName: string): Promise<string> {
    this.closeConnectionOnly();
    this.isRoomAdmin = true;
    this.localSenderName = senderName || 'Host';
    this.localAvatar = pickRandomAvatar();
    this.partnerName = 'Waiting...';
    this.callbacks.onStateChange('creating_offer');

    return new Promise((resolve, reject) => {
      const attempt = (triesLeft: number) => {
        const code = generateRoomCode5();
        const p = new Peer(`${PEER_ID_PREFIX}${code}`, this.getPeerOptions());
        this.peer = p;

        let settled = false;

        p.on('open', () => {
          settled = true;
          this.broadcastMembersList();
          this.callbacks.onStateChange('awaiting_answer');
          resolve(code);
        });

        p.on('connection', (conn) => {
          this.attachPeerDataConnection(conn, true);
        });

        p.on('call', (call) => {
          call.answer(this.voiceStream || new MediaStream());
          this.attachVoiceCall(call);
        });

        p.on('disconnected', () => {
          try {
            p.reconnect();
          } catch {
            // Ignore
          }
        });

        p.on('error', (err: { type?: string }) => {
          if (err?.type === 'unavailable-id' && triesLeft > 0 && !settled) {
            try {
              p.destroy();
            } catch {
              // Ignore
            }
            attempt(triesLeft - 1);
            return;
          }
          const msg = `Connection error: ${err?.type || 'network'}`;
          this.callbacks.onStateChange('failed', msg);
          if (!settled) {
            settled = true;
            reject(new Error(msg));
          }
        });
      };

      attempt(3);
    });
  }

  public joinRoom(roomCode: string, senderName: string): Promise<void> {
    const cleanCode = roomCode.trim().toUpperCase();
    if (!cleanCode) {
      return Promise.reject(new Error('Please enter a 5-character room code.'));
    }

    this.closeConnectionOnly();
    this.isRoomAdmin = false;
    this.localSenderName = senderName || 'Guest';
    this.localAvatar = pickRandomAvatar();
    this.partnerName = 'Host';
    this.callbacks.onStateChange('connecting');

    return new Promise((resolve, reject) => {
      const p = new Peer(this.getPeerOptions());
      this.peer = p;
      let settled = false;

      p.on('open', () => {
        const conn = p.connect(`${PEER_ID_PREFIX}${cleanCode}`, { reliable: true });
        this.attachPeerDataConnection(conn, false);
        if (!settled) {
          settled = true;
          resolve();
        }
      });

      p.on('call', (call) => {
        call.answer(this.voiceStream || new MediaStream());
        this.attachVoiceCall(call);
      });

      p.on('disconnected', () => {
        try {
          p.reconnect();
        } catch {
          // Ignore
        }
      });

      p.on('error', (err: { type?: string }) => {
        const msg =
          err?.type === 'peer-unavailable'
            ? `Room ${cleanCode} not found. Ensure your partner is online.`
            : `Connection error: ${err?.type || 'network'}`;
        this.callbacks.onStateChange('failed', msg);
        if (!settled) {
          settled = true;
          reject(new Error(msg));
        }
      });
    });
  }

  private async ensureEcdhKeys(): Promise<string> {
    if (!this.ecdhPair) {
      this.ecdhPair = await generateEcdhKeyPair();
    }
    return exportPublicKeyBase64(this.ecdhPair.publicKey);
  }

  private createPeerConnection(): RTCPeerConnection {
    this.closeConnectionOnly();
    this.gatheredCandidates = [];

    const pc = new RTCPeerConnection({
      iceServers: DEFAULT_ICE_SERVERS,
      iceCandidatePoolSize: 10,
      iceTransportPolicy: 'all',
    });

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        this.gatheredCandidates.push(event.candidate.toJSON());
      }
    };

    pc.onconnectionstatechange = () => {
      const state = pc.connectionState;
      if (state === 'connected') {
        this.callbacks.onStateChange('connected');
      } else if (state === 'disconnected') {
        this.callbacks.onStateChange('disconnected', 'Connection interrupted. You can reconnect using a fresh pairing code.');
      } else if (state === 'failed') {
        this.callbacks.onStateChange('failed', 'Could not reach peer directly. Symmetric NAT or strict firewalls may require a TURN relay.');
      } else if (state === 'connecting') {
        this.callbacks.onStateChange('connecting');
      }
    };

    pc.ondatachannel = (event) => {
      this.attachDataChannel(event.channel);
    };

    this.pc = pc;
    return pc;
  }

  private attachDataChannel(channel: RTCDataChannel): void {
    this.dc = channel;
    channel.onopen = () => {
      this.callbacks.onStateChange('connected');
      this.callbacks.onChannelOpen(this.sharedAesKey, this.keyFingerprint, this.partnerName);
    };
    channel.onclose = () => {
      this.callbacks.onStateChange('disconnected');
      this.callbacks.onChannelClose();
    };
    channel.onerror = () => {
      this.callbacks.onStateChange('failed', 'Data channel error occurred.');
    };
    channel.onmessage = (event) => {
      if (typeof event.data === 'string') {
        this.callbacks.onMessage(event.data);
      }
    };
  }

  private waitForIceGathering(pc: RTCPeerConnection, timeoutMs = 3500): Promise<void> {
    if (pc.iceGatheringState === 'complete') {
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        pc.removeEventListener('icegatheringstatechange', onStateChange);
        window.clearTimeout(timer);
        resolve();
      };
      const onStateChange = () => {
        if (pc.iceGatheringState === 'complete') {
          finish();
        }
      };
      const timer = window.setTimeout(finish, timeoutMs);
      pc.addEventListener('icegatheringstatechange', onStateChange);
    });
  }

  public async createInvitationOffer(params: {
    senderId: string;
    senderName: string;
    roomTitle: string;
  }): Promise<string> {
    this.callbacks.onStateChange('creating_offer');
    const pc = this.createPeerConnection();
    const channel = pc.createDataChannel('christmas-tree-sync', { ordered: true });
    this.attachDataChannel(channel);

    const ecdhPublicKey = await this.ensureEcdhKeys();
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await this.waitForIceGathering(pc);

    const bundle: SignalingBundle = {
      v: 1,
      kind: 'offer',
      sdp: pc.localDescription ?? offer,
      candidates: this.gatheredCandidates,
      ecdhPublicKey,
      senderName: params.senderName,
      senderId: params.senderId,
      roomTitle: params.roomTitle,
    };

    this.callbacks.onStateChange('awaiting_answer');
    return encodeSignalingBundle(bundle);
  }

  public async acceptOfferAndCreateAnswer(
    offerCode: string,
    params: { senderId: string; senderName: string },
  ): Promise<{ answerCode: string; partnerName: string; fingerprint: string; roomTitle?: string }> {
    const offerBundle = decodeSignalingBundle(offerCode, 'offer');
    this.callbacks.onStateChange('creating_answer');

    const pc = this.createPeerConnection();
    const localPubKey = await this.ensureEcdhKeys();
    const remotePub = await importPublicKeyBase64(offerBundle.ecdhPublicKey);
    this.sharedAesKey = await deriveSharedE2eeKey(this.ecdhPair!.privateKey, remotePub);
    this.keyFingerprint = await computeKeyFingerprint(offerBundle.ecdhPublicKey);
    this.partnerName = offerBundle.senderName || 'Partner';

    await pc.setRemoteDescription(new RTCSessionDescription(offerBundle.sdp));
    for (const candidate of offerBundle.candidates) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {
        // Ignore stale candidates
      }
    }

    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    await this.waitForIceGathering(pc);

    const answerBundle: SignalingBundle = {
      v: 1,
      kind: 'answer',
      sdp: pc.localDescription ?? answer,
      candidates: this.gatheredCandidates,
      ecdhPublicKey: localPubKey,
      senderName: params.senderName,
      senderId: params.senderId,
    };

    this.callbacks.onStateChange('connecting');
    return {
      answerCode: encodeSignalingBundle(answerBundle),
      partnerName: this.partnerName,
      fingerprint: this.keyFingerprint,
      roomTitle: offerBundle.roomTitle,
    };
  }

  public async acceptAnswerCode(answerCode: string): Promise<{ partnerName: string; fingerprint: string }> {
    if (!this.pc || !this.ecdhPair) {
      throw new Error('Create an Invitation Code first before pasting a Reply Code.');
    }
    const answerBundle = decodeSignalingBundle(answerCode, 'answer');
    const remotePub = await importPublicKeyBase64(answerBundle.ecdhPublicKey);
    this.sharedAesKey = await deriveSharedE2eeKey(this.ecdhPair.privateKey, remotePub);
    this.keyFingerprint = await computeKeyFingerprint(answerBundle.ecdhPublicKey);
    this.partnerName = answerBundle.senderName || 'Partner';

    this.callbacks.onStateChange('connecting');
    await this.pc.setRemoteDescription(new RTCSessionDescription(answerBundle.sdp));
    for (const candidate of answerBundle.candidates) {
      try {
        await this.pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {
        // Ignore stale candidates
      }
    }

    return {
      partnerName: this.partnerName,
      fingerprint: this.keyFingerprint,
    };
  }

  public sendRaw(payload: string): boolean {
    if (this.isRoomAdmin && this.hostClients.size > 0) {
      let sent = false;
      this.hostClients.forEach(({ conn }) => {
        if (conn.open) {
          conn.send(payload);
          sent = true;
        }
      });
      return sent;
    }
    if (this.peerConn?.open) {
      this.peerConn.send(payload);
      return true;
    }
    if (this.dc && this.dc.readyState === 'open') {
      this.dc.send(payload);
      return true;
    }
    return false;
  }

  private closeConnectionOnly(): void {
    this.stopVoice();
    this.hostClients.forEach(({ conn }) => {
      try {
        conn.close();
      } catch {
        // Ignore
      }
    });
    this.hostClients.clear();
    this.members = [];
    this.isRoomAdmin = false;
    this.callbacks.onMembersChange?.([], false);
    if (this.peerConn) {
      try {
        this.peerConn.close();
      } catch {
        // Ignore
      }
      this.peerConn = null;
    }
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // Ignore
      }
      this.peer = null;
    }
    if (this.dc) {
      try {
        this.dc.close();
      } catch {
        // Ignore
      }
      this.dc = null;
    }
    if (this.pc) {
      try {
        this.pc.close();
      } catch {
        // Ignore
      }
      this.pc = null;
    }
  }

  public disconnect(): void {
    this.closeConnectionOnly();
    this.sharedAesKey = null;
    this.keyFingerprint = null;
    this.callbacks.onStateChange('idle');
  }
}
