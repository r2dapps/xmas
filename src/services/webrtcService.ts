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

export interface WebRTCServiceCallbacks {
  onStateChange: (state: PeerConnectionState, detail?: string) => void;
  onMessage: (rawJson: string) => void;
  onChannelOpen: (sharedKey: CryptoKey | null, fingerprint: string | null, partnerName: string) => void;
  onChannelClose: () => void;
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

export class WebRTCService {
  private pc: RTCPeerConnection | null = null;
  private dc: RTCDataChannel | null = null;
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
    return this.dc?.readyState === 'open';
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
    if (this.dc && this.dc.readyState === 'open') {
      this.dc.send(payload);
      return true;
    }
    return false;
  }

  private closeConnectionOnly(): void {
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
