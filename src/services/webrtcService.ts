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
}

const DEFAULT_ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
  { urls: 'stun:global.stun.twilio.com:3478' },
  {
    urls: [
      'turn:openrelay.metered.ca:80',
      'turn:openrelay.metered.ca:443',
      'turn:openrelay.metered.ca:443?transport=tcp',
    ],
    username: 'openrelayproject',
    credential: 'openrelayproject',
  },
];

const PEER_ID_PREFIX = 'noel-';

function generateRoomCode5(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 5 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
}

export class WebRTCService {
  private pc: RTCPeerConnection | null = null;
  private dc: RTCDataChannel | null = null;
  private peer: Peer | null = null;
  private peerConn: DataConnection | null = null;
  private voiceStream: MediaStream | null = null;
  private activeVoiceCall: MediaConnection | null = null;
  private voiceAudioEl: HTMLAudioElement | null = null;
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
    return this.dc?.readyState === 'open' || Boolean(this.peerConn?.open);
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
    this.activeVoiceCall = call;
    call.on('stream', (remoteStream) => {
      if (!this.voiceAudioEl) {
        this.voiceAudioEl = document.createElement('audio');
        this.voiceAudioEl.autoplay = true;
        this.voiceAudioEl.setAttribute('playsinline', 'true');
        this.voiceAudioEl.style.display = 'none';
        document.body.appendChild(this.voiceAudioEl);
      }
      this.voiceAudioEl.srcObject = remoteStream;
      this.voiceAudioEl.play().catch(() => {});
      this.remoteVoiceConnected = true;
      this.emitVoiceState('Partner voice connected');
    });
    call.on('close', () => {
      if (this.voiceAudioEl) {
        this.voiceAudioEl.pause();
        this.voiceAudioEl.srcObject = null;
      }
      if (this.activeVoiceCall === call) {
        this.activeVoiceCall = null;
      }
      this.remoteVoiceConnected = false;
      this.emitVoiceState();
    });
    call.on('error', () => {
      this.remoteVoiceConnected = false;
      this.emitVoiceState('Voice call error');
    });
  }

  public async toggleVoice(): Promise<void> {
    if (!this.peerConn?.open || !this.peer) {
      this.emitVoiceState('Connect via Room Code first to use live voice chat');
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

        const track = this.voiceStream.getAudioTracks()[0];
        if (this.activeVoiceCall?.peerConnection) {
          const senders = this.activeVoiceCall.peerConnection.getSenders();
          const audioSender = senders.find((s) => s.track && s.track.kind === 'audio');
          if (audioSender && track) {
            await audioSender.replaceTrack(track);
          } else if (track) {
            this.activeVoiceCall.peerConnection.addTrack(track, this.voiceStream);
          }
        } else if (this.peerConn.peer) {
          const call = this.peer.call(this.peerConn.peer, this.voiceStream);
          this.attachVoiceCall(call);
        }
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
    }
  }

  public stopVoice(): void {
    if (this.voiceStream) {
      this.voiceStream.getTracks().forEach((t) => t.stop());
      this.voiceStream = null;
    }
    if (this.activeVoiceCall) {
      try {
        this.activeVoiceCall.close();
      } catch {
        // Ignore
      }
      this.activeVoiceCall = null;
    }
    if (this.voiceAudioEl) {
      this.voiceAudioEl.pause();
      this.voiceAudioEl.srcObject = null;
      this.voiceAudioEl.remove();
      this.voiceAudioEl = null;
    }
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

  private attachPeerDataConnection(conn: DataConnection): void {
    this.peerConn = conn;
    let opened = false;

    const handleOpen = () => {
      if (opened) return;
      opened = true;
      this.sharedAesKey = null;
      this.keyFingerprint = null;
      try {
        conn.send(JSON.stringify({ __noelHello: true, senderName: this.localSenderName }));
      } catch {
        // Ignore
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
        const maybeHello = JSON.parse(data) as { __noelHello?: boolean; senderName?: string };
        if (maybeHello.__noelHello) {
          if (maybeHello.senderName) {
            this.partnerName = maybeHello.senderName;
            this.callbacks.onChannelOpen(null, null, this.partnerName);
          }
          return;
        }
      } catch {
        // Regular sync message
      }
      this.callbacks.onMessage(data);
    });

    conn.on('close', () => {
      if (this.peerConn === conn) {
        this.peerConn = null;
      }
      this.stopVoice();
      this.callbacks.onStateChange('disconnected', 'Partner disconnected.');
      this.callbacks.onChannelClose();
    });

    conn.on('error', () => {
      this.callbacks.onStateChange('failed', 'Peer connection error occurred.');
    });
  }

  public hostRoom(senderName: string): Promise<string> {
    this.closeConnectionOnly();
    this.localSenderName = senderName || 'Host';
    this.partnerName = 'Partner';
    this.callbacks.onStateChange('creating_offer');

    return new Promise((resolve, reject) => {
      const attempt = (triesLeft: number) => {
        const code = generateRoomCode5();
        const p = new Peer(`${PEER_ID_PREFIX}${code}`, this.getPeerOptions());
        this.peer = p;

        let settled = false;

        p.on('open', () => {
          settled = true;
          this.callbacks.onStateChange('awaiting_answer');
          resolve(code);
        });

        p.on('connection', (conn) => {
          if (this.peerConn?.open) {
            conn.close();
            return;
          }
          this.attachPeerDataConnection(conn);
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
    this.localSenderName = senderName || 'Guest';
    this.partnerName = 'Partner';
    this.callbacks.onStateChange('connecting');

    return new Promise((resolve, reject) => {
      const p = new Peer(this.getPeerOptions());
      this.peer = p;
      let settled = false;

      p.on('open', () => {
        const conn = p.connect(`${PEER_ID_PREFIX}${cleanCode}`, { reliable: true });
        this.attachPeerDataConnection(conn);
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
