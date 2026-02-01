export enum RestorationMode {
  RESTORE = 'RESTORE',
  COLORIZE = 'COLORIZE',
  DENOISE = 'DENOISE',
  CUSTOM = 'CUSTOM'
}

export interface ProcessingState {
  isProcessing: boolean;
  progressStep: string; // e.g., "Uploading...", "Analyzing...", "Generating..."
  error: string | null;
}

export interface ImageFile {
  file: File;
  previewUrl: string;
  base64: string;
  mimeType: string;
}

export interface RestorationResult {
  originalUrl: string;
  processedUrl: string;
  mode: RestorationMode;
  promptUsed: string;
}