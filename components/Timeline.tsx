import React, { useCallback, useRef, useEffect } from 'react';

interface TimelineProps {
  duration: number;
  currentTime: number;
  trimStart: number;
  trimEnd: number;
  onTrimChange: (start: number, end: number) => void;
  onSeek: (time: number) => void;
}

const Timeline: React.FC<TimelineProps> = ({
  duration,
  currentTime,
  trimStart,
  trimEnd,
  onTrimChange,
  onSeek,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  // Helper to format time
  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  // Convert time to percentage
  const getPercent = (time: number) => {
    if (duration === 0) return 0;
    return (time / duration) * 100;
  };

  const handleMouseDown = (type: 'start' | 'end' | 'scrub') => (e: React.MouseEvent) => {
    e.preventDefault();
    const container = containerRef.current;
    if (!container) return;

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const relativeX = moveEvent.clientX - rect.left;
      let percentage = Math.max(0, Math.min(1, relativeX / rect.width));
      let newTime = percentage * duration;

      if (type === 'scrub') {
        // Constrain scrub to trim bounds
        newTime = Math.max(trimStart, Math.min(trimEnd, newTime));
        onSeek(newTime);
      } else if (type === 'start') {
        // Constrain start to be before end (minus min duration logic could go here)
        newTime = Math.min(newTime, trimEnd - 1); 
        newTime = Math.max(0, newTime);
        onTrimChange(newTime, trimEnd);
      } else if (type === 'end') {
        // Constrain end to be after start
        newTime = Math.max(newTime, trimStart + 1);
        newTime = Math.min(duration, newTime);
        onTrimChange(trimStart, newTime);
      }
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  return (
    <div className="flex flex-col gap-1 select-none">
      <div className="flex justify-between text-[10px] text-slate-400 font-mono">
        <span>{formatTime(trimStart)}</span>
        <span>{formatTime(trimEnd)}</span>
      </div>
      
      <div 
        ref={containerRef}
        className="relative w-full h-8 bg-slate-800 rounded flex items-center cursor-pointer group"
        onMouseDown={handleMouseDown('scrub')}
      >
        {/* Total Duration Bar */}
        <div className="absolute inset-x-0 h-1 bg-slate-700 rounded-full top-1/2 -translate-y-1/2 overflow-hidden"></div>

        {/* Active Area (Trimmed) */}
        <div 
          className="absolute h-full top-0 bg-blue-500/20 border-t-2 border-b-2 border-blue-500/50"
          style={{
            left: `${getPercent(trimStart)}%`,
            width: `${getPercent(trimEnd - trimStart)}%`
          }}
        ></div>

        {/* Playhead */}
        <div 
          className="absolute top-0 h-full w-0.5 bg-white z-20 shadow-[0_0_8px_rgba(255,255,255,0.5)]"
          style={{ left: `${getPercent(currentTime)}%` }}
        >
            <div className="absolute -top-1 -translate-x-1/2 w-2 h-2 bg-white rounded-full"></div>
        </div>

        {/* Start Handle */}
        <div 
          className="absolute h-full w-4 -ml-2 top-0 cursor-ew-resize z-10 flex items-center justify-center hover:scale-110 transition-transform"
          style={{ left: `${getPercent(trimStart)}%` }}
          onMouseDown={(e) => { e.stopPropagation(); handleMouseDown('start')(e); }}
        >
          <div className="w-1.5 h-6 bg-blue-400 rounded-full shadow-sm"></div>
        </div>

        {/* End Handle */}
        <div 
          className="absolute h-full w-4 -ml-2 top-0 cursor-ew-resize z-10 flex items-center justify-center hover:scale-110 transition-transform"
          style={{ left: `${getPercent(trimEnd)}%` }}
          onMouseDown={(e) => { e.stopPropagation(); handleMouseDown('end')(e); }}
        >
          <div className="w-1.5 h-6 bg-blue-400 rounded-full shadow-sm"></div>
        </div>
      </div>
    </div>
  );
};

export default Timeline;