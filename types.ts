export interface VideoTrack {
  id: string;
  file: File;
  src: string;
  name: string;
  duration: number; // in seconds
  trimStart: number; // in seconds
  trimEnd: number; // in seconds
  format: 'mp4' | 'mov';
  isPlaying: boolean;
  progress: number; // current time in seconds
}

export type ExportStatus = 'idle' | 'processing' | 'done';

export interface DragState {
  isDragging: boolean;
}