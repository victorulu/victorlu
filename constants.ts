import { VideoTrack } from './types';

export const MAX_TRACKS = 8;

export const ACCEPTED_VIDEO_TYPES = "video/mp4,video/quicktime,video/x-m4v,video/*";

export const INITIAL_TRACK_STATE: Partial<VideoTrack> = {
  trimStart: 0,
  trimEnd: 0,
  format: 'mp4',
  isPlaying: false,
  progress: 0,
};