import { AppMode, BackupPayload } from '../types/christmas';

export function serializeBackup(payload: BackupPayload): string {
  return JSON.stringify(payload, null, 2);
}

export function parseAndValidateBackup(rawJson: string, expectedMode?: AppMode): BackupPayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Selected file is not valid JSON.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid backup structure.');
  }

  const candidate = parsed as Partial<BackupPayload>;
  if (candidate.formatVersion !== 1 || !candidate.mode || !candidate.data) {
    throw new Error('Unsupported backup format version.');
  }

  if (expectedMode && candidate.mode !== expectedMode) {
    throw new Error(
      `This backup belongs to ${candidate.mode === 'solo' ? 'Solo' : 'Together'} mode and cannot be imported into ${expectedMode === 'solo' ? 'Solo' : 'Together'} mode.`,
    );
  }

  if (!Array.isArray(candidate.data.decorations) || !Array.isArray(candidate.data.history)) {
    throw new Error('Backup is missing decorations or history records.');
  }

  return candidate as BackupPayload;
}

export function triggerFileDownload(filename: string, content: string | Blob, mimeType = 'application/json'): void {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
