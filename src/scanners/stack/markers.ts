import type { Confidence } from '../../shared/types.js';

export interface StackMarker {
  file: string;
  weight: number;
  indicates: {
    language: string;
    framework?: string;
    runtime?: string;
    packageManager?: string;
  };
  check?: (content: string) => { framework?: string; confidence?: Confidence } | null;
}

export const MARKERS: StackMarker[] = [];
