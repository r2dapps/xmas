import { useCallback, useState } from 'react';
import { AppMode, BackupPayload } from '../types/christmas';
import { soloDatabase } from '../services/soloDatabase';
import { togetherDatabase } from '../services/togetherDatabase';
import { parseAndValidateBackup, serializeBackup, triggerFileDownload } from '../utils/exportImport';

export function useLocalDatabase(mode: AppMode, localKey: CryptoKey | null) {
  const [busy, setBusy] = useState(false);

  const exportModeBackup = useCallback(async () => {
    setBusy(true);
    try {
      const payload =
        mode === 'solo'
          ? await soloDatabase.exportBackup(localKey)
          : await togetherDatabase.exportBackup(localKey);
      const stamp = new Date().toISOString().slice(0, 10);
      triggerFileDownload(`noel-together-${mode}-${stamp}.json`, serializeBackup(payload));
    } finally {
      setBusy(false);
    }
  }, [mode, localKey]);

  const importModeBackup = useCallback(
    async (file: File): Promise<BackupPayload> => {
      setBusy(true);
      try {
        const text = await file.text();
        const payload = parseAndValidateBackup(text, mode);
        if (mode === 'solo') {
          await soloDatabase.importBackup(payload, localKey);
        } else {
          await togetherDatabase.importBackup(payload, localKey);
        }
        return payload;
      } finally {
        setBusy(false);
      }
    },
    [mode, localKey],
  );

  return {
    busy,
    exportModeBackup,
    importModeBackup,
  };
}
