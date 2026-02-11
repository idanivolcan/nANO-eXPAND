
export type ExpansionDirection = 'top' | 'bottom' | 'left' | 'right' | 'all';

export type ExpansionScale = '1.25' | '1.5' | '2';

export interface OutpaintSettings {
  direction: ExpansionDirection;
  scale: ExpansionScale;
  lockAspectRatio: boolean;
}

export interface ImageState {
  original: string | null;
  processed: string | null;
  history: string[]; // Stores base64 strings of each state
  currentIndex: number;
  isLoading: boolean;
  error: string | null;
}
