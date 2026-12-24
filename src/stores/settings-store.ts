/**
 * Settings store: every preference on /me/settings. Persisted to localStorage
 * (`tagai-settings`). Stage B can mirror this to the users table.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { safeStorage } from '@/lib/storage';
import { MAX_CUSTOM_RULES } from '@/lib/game/setup-options';

export type TextSize = 'normal' | 'large' | 'xlarge';
export type MotionPref = 'system' | 'reduce' | 'full';
export type PotStyle = 'solo' | 'split' | 'chipin';
export type Language = 'en' | 'fil' | 'taglish';

export interface Settings {
  // Game defaults
  defaultDeck: string;
  defaultLength: number;
  skipTopics: string[];
  defaultDrinkRule: string;
  nonDrinkingDefault: boolean;
  customRules: string[];
  potStyle: PotStyle;
  // Playing
  vibration: boolean;
  sounds: boolean;
  volume: number; // 0..1
  keepAwake: boolean;
  swipe: boolean;
  undoSeconds: 3 | 5 | 8;
  confirmTrash: boolean;
  leftHanded: boolean;
  /** Cards in one game, wild cards on top. Chosen on Pick decks and remembered (D113). */
  gameLength: GameLength;
  // Display
  textSize: TextSize;
  motion: MotionPref;
  highContrast: boolean;
  language: Language;
  /** Set once the hidden options were unlocked from Settings. */
  hiddenUnlocked: boolean;
  // Developer
  testPurchases: boolean;
}

export type GameLength = 30 | 60 | 'all';

export const DEFAULT_SETTINGS: Settings = {
  defaultDeck: 'barkada',
  defaultLength: 20,
  skipTopics: [] as string[],
  defaultDrinkRule: 'Classic',
  nonDrinkingDefault: false,
  customRules: [],
  potStyle: 'solo',
  vibration: true,
  sounds: false,
  volume: 0.6,
  keepAwake: true,
  swipe: true,
  undoSeconds: 5,
  confirmTrash: false,
  leftHanded: false,
  gameLength: 30,
  textSize: 'normal',
  motion: 'system',
  highContrast: false,
  language: 'en',
  hiddenUnlocked: false,
  testPurchases: false,
};

interface SettingsState extends Settings {
  set: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  addRule: (text: string) => boolean;
  removeRule: (text: string) => void;
  reset: () => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      ...DEFAULT_SETTINGS,
      set: (key, value) => set({ [key]: value } as Partial<Settings>),
      addRule: (text) => {
        const t = text.trim();
        const { customRules } = get();
        if (!t || customRules.length >= MAX_CUSTOM_RULES || customRules.includes(t)) return false;
        set({ customRules: [...customRules, t] });
        return true;
      },
      removeRule: (text) => set((s) => ({ customRules: s.customRules.filter((r) => r !== text) })),
      reset: () => set({ ...DEFAULT_SETTINGS }),
    }),
    {
      name: 'tagai-settings',
      version: 2,
      migrate: (state) => {
        const old = state as Partial<Settings>;
        return { ...old, skipTopics: (old.skipTopics ?? []).filter((t) => t !== '18+ Cards') } as SettingsState;
      },
      storage: safeStorage(),
      skipHydration: true,
      partialize: (s) => {
        const { set: _s, addRule: _a, removeRule: _r, reset: _x, ...data } = s;
        void _s; void _a; void _r; void _x;
        return data;
      },
    }
  )
);

/** Non-hook read for code outside React (haptics, sound). */
export const getSettings = (): Settings => useSettingsStore.getState();
