import React, { useRef, useEffect, useState } from 'react';
import { VideoTrack } from '../types';
import Timeline from './Timeline';
import { Play, Pause, X, FileVideo, Download, Loader2, Settings2, Scissors } from 'lucide-react';
import { trimVideo } from '../utils';

interface VideoSlotProps {
  track: VideoTrack;
  onUpdate: (id: string, updates: Partial<VideoTrack>) => void;
  onRemove: (id: string) => void;
}

const VideoSlot: React.FC<VideoSlotProps> = ({ track, onUpdate, onRemove }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);

  // Sync play state
  useEffect(() => {
    if (videoRef.current) {
      if (track.isPlaying) {
        videoRef.current.play().catch(e => {
            console.warn("Autoplay blocked", e);
            onUpdate(track.id, { isPlaying: false });
        });
      } else {
        videoRef.current.pause();
      }
    }
  }, [track.isPlaying, track.id, onUpdate]);

  // Sync time loop
  const handleTimeUpdate = () => {
    if (videoRef.current) {
      const current = videoRef.current.currentTime;
      
      // Loop logic
      if (current >= track.trimEnd) {
        videoRef.current.currentTime = track.trimStart;
        if (track.isPlaying) {
            // Keep playing from start
        }
      }
      
      onUpdate(track.id, { progress: current });
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      const duration = videoRef.current.duration;
      // Initialize trim to full duration if not set
      if (track.duration === 0) {
         onUpdate(track.id, { 
            duration, 
            trimEnd: duration, 
            trimStart: 0 
        });
      }
    }
  };

  const handleSeek = (time: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      onUpdate(track.id, { progress: time });
    }
  };

  const togglePlay = () => {
    onUpdate(track.id, { isPlaying: !track.isPlaying });
  };

  // 1. One-click 7s trim
  const handleQuickTrim = () => {
    const newStart = track.progress;
    let newEnd = newStart + 7;
    
    // Clamp to duration
    if (newEnd > track.duration) {
        newEnd = track.duration;
    }
    
    onUpdate(track.id, { trimStart: newStart, trimEnd: newEnd });
  };

  // 2. Export based on In/Out points (Filename logic + Real trim)
  const handleExport = async () => {
    setIsExporting(true);
    setExportProgress(0);
    
    try {
        const { blob, recommendedExt } = await trimVideo(
            track.src, 
            track.trimStart, 
            track.trimEnd,
            (p) => setExportProgress(p)
        );

        // Construct filename with trim points
        const startStr = track.trimStart.toFixed(1).replace('.', '_');
        const endStr = track.trimEnd.toFixed(1).replace('.', '_');
        const nameParts = track.name.split('.');
        const baseName = nameParts.slice(0, -1).join('.');
        
        // Use user preference extension if matches (or force it, knowing container might be different but usually playable)
        // Or strictly use recommendedExt. Let's try to honor user request if possible or append.
        const ext = track.format; 
        
        const exportName = `${baseName}_cut_${startStr}-${endStr}.${ext}`;
        
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = exportName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    } catch (error) {
        console.error("Export failed", error);
        alert("Export failed: " + (error as Error).message);
    } finally {
        setIsExporting(false);
        setExportProgress(0);
    }
  };

  return (
    <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden flex flex-col shadow-xl hover:border-slate-700 transition-colors group">
      {/* Header */}
      <div className="h-10 px-4 bg-slate-950/50 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-2 overflow-hidden">
          <FileVideo size={14} className="text-blue-400 shrink-0" />
          <span className="text-xs font-medium text-slate-300 truncate max-w-[150px]" title={track.name}>
            {track.name}
          </span>
        </div>
        <button 
          onClick={() => onRemove(track.id)}
          className="text-slate-500 hover:text-red-400 transition-colors"
        >
          <X size={16} />
        </button>
      </div>

      {/* Video Preview */}
      <div className="relative flex-1 bg-black group-hover:bg-slate-950 transition-colors min-h-[160px]">
        <video
          ref={videoRef}
          src={track.src}
          className="absolute inset-0 w-full h-full object-contain"
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onClick={togglePlay}
        />
        
        {/* Play Overlay (Center) */}
        {!track.isPlaying && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 pointer-events-none">
            <div className="w-12 h-12 bg-white/10 backdrop-blur-sm rounded-full flex items-center justify-center text-white shadow-lg">
              <Play size={20} fill="currentColor" className="ml-1" />
            </div>
          </div>
        )}

        {/* Export Overlay */}
        {isExporting && (
            <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-20">
                <Loader2 size={32} className="text-blue-500 animate-spin mb-2" />
                <span className="text-xs font-medium text-blue-200">Rendering...</span>
                <div className="w-24 h-1 bg-slate-800 rounded-full mt-2 overflow-hidden">
                    <div className="h-full bg-blue-500 transition-all duration-100" style={{ width: `${exportProgress * 100}%` }}></div>
                </div>
            </div>
        )}
      </div>

      {/* Controls */}
      <div className="p-3 bg-slate-900 space-y-3">
        {/* Timeline */}
        <Timeline 
          duration={track.duration}
          currentTime={track.progress}
          trimStart={track.trimStart}
          trimEnd={track.trimEnd}
          onTrimChange={(s, e) => onUpdate(track.id, { trimStart: s, trimEnd: e })}
          onSeek={handleSeek}
        />

        {/* Action Bar */}
        <div className="flex items-center justify-between pt-1 gap-2">
            <div className="flex items-center gap-2">
                <button 
                    onClick={togglePlay}
                    className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
                >
                    {track.isPlaying ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}
                </button>
                
                {/* 7s Button */}
                <button 
                    onClick={handleQuickTrim}
                    title="Set 7s Clip from current position"
                    className="relative w-8 h-8 flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-yellow-500 transition-colors group/cut"
                >
                    <Scissors size={14} />
                    <span className="absolute -top-2 -right-2 text-[8px] font-bold text-slate-900 bg-yellow-500 px-1 rounded-sm shadow-sm group-hover/cut:scale-110 transition-transform">
                        7s
                    </span>
                </button>
            </div>

            <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 bg-slate-950 rounded-lg p-1 border border-slate-800">
                     <select 
                        value={track.format}
                        onChange={(e) => onUpdate(track.id, { format: e.target.value as 'mp4' | 'mov' })}
                        className="bg-transparent text-[10px] font-medium text-slate-300 outline-none px-1 uppercase cursor-pointer"
                     >
                        <option value="mp4">MP4</option>
                        <option value="mov">MOV</option>
                     </select>
                </div>

                <button 
                    onClick={handleExport}
                    disabled={isExporting}
                    className={`
                        h-8 px-3 rounded-lg flex items-center gap-2 text-xs font-semibold
                        transition-all duration-200
                        ${isExporting 
                            ? 'bg-slate-800 text-slate-500 cursor-not-allowed' 
                            : 'bg-blue-600 hover:bg-blue-500 text-white shadow-[0_0_15px_-3px_rgba(37,99,235,0.4)]'
                        }
                    `}
                >
                    {isExporting ? '...' : <Download size={12} />}
                    {isExporting ? 'Render' : 'Export'}
                </button>
            </div>
        </div>
      </div>
    </div>
  );
};

export default VideoSlot;