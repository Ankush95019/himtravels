import { Injectable } from '@nestjs/common';
import {
  DEFAULT_SETTINGS,
  sanitizeSettingsPatch,
  toPublicSettings,
  type SiteSettings,
} from './settings.engine';

/**
 * In-memory site settings store (same pattern as feature flags /
 * city launches: single-instance demo ops, resets to defaults on
 * restart). Swap for a Prisma-backed store at commercial scale.
 */
@Injectable()
export class SettingsService {
  private settings: SiteSettings = {
    ...DEFAULT_SETTINGS,
    updatedAt: new Date().toISOString(),
  };

  getSettings(): SiteSettings {
    return { ...this.settings };
  }

  getPublicSettings() {
    return toPublicSettings(this.settings);
  }

  update(body: any): SiteSettings {
    const clean = sanitizeSettingsPatch(body);
    this.settings = {
      ...this.settings,
      ...clean,
      updatedAt: new Date().toISOString(),
    };
    return this.getSettings();
  }
}
