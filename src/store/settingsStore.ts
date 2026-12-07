import { AppSettings } from '../types/christmas';
import { createDefaultSettings, soloDatabase } from '../services/soloDatabase';

export const settingsStore = {
  async load(): Promise<AppSettings> {
    return soloDatabase.getSettings();
  },
  async save(settings: AppSettings): Promise<void> {
    await soloDatabase.saveSettings(settings);
  },
  getDefaults(): AppSettings {
    return createDefaultSettings();
  },
};
