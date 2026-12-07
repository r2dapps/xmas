export interface SignalingBundle {
  v: 1;
  kind: 'offer' | 'answer';
  sdp: RTCSessionDescriptionInit;
  candidates: RTCIceCandidateInit[];
  ecdhPublicKey: string;
  senderName: string;
  senderId: string;
  roomTitle?: string;
}

const PREFIX = 'NOEL1:';

function utf8ToBase64(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToUtf8(b64: string): string {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function encodeSignalingBundle(bundle: SignalingBundle): string {
  const json = JSON.stringify(bundle);
  return `${PREFIX}${utf8ToBase64(json)}`;
}

export function decodeSignalingBundle(rawCode: string, expectedKind?: 'offer' | 'answer'): SignalingBundle {
  const trimmed = rawCode.trim();
  if (!trimmed) {
    throw new Error('Please paste a connection code first.');
  }

  let jsonText = trimmed;
  if (trimmed.startsWith(PREFIX)) {
    try {
      jsonText = base64ToUtf8(trimmed.slice(PREFIX.length));
    } catch {
      throw new Error('Connection code is malformed or incomplete.');
    }
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('Could not read connection code. Make sure the entire code was copied.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid connection code payload.');
  }

  const bundle = parsed as Partial<SignalingBundle>;
  if (
    bundle.v !== 1 ||
    (bundle.kind !== 'offer' && bundle.kind !== 'answer') ||
    !bundle.sdp ||
    !bundle.ecdhPublicKey ||
    !Array.isArray(bundle.candidates)
  ) {
    throw new Error('This code is missing required pairing details.');
  }

  if (expectedKind && bundle.kind !== expectedKind) {
    throw new Error(
      expectedKind === 'offer'
        ? 'Expected an Invitation Code, but received a Reply Code.'
        : 'Expected a Reply Code, but received an Invitation Code.',
    );
  }

  return bundle as SignalingBundle;
}
