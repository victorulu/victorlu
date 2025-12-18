import React, { useState, useCallback } from 'react';
import { VideoTrack } from './types';
import { MAX_TRACKS, INITIAL_TRACK_STATE } from './constants';
import Sidebar from './components/Sidebar';
import VideoSlot from './components/VideoSlot';
import { Plus, Trash2, Download, Loader2 } from 'lucide-react';
import { trimVideo } from './utils';

const App: React.FC = () => {
  const [tracks, setTracks] = useState<VideoTrack[]>([]);
  const [isBatchExporting, setIsBatchExporting] = useState(false);
  const [batchProgress, setBatchProgress] = useState<string>("");

  const handleUpload = useCallback((files: FileList | null) => {
    if (!files) return;

    const newTracks: VideoTrack[] = [];
    let slotsAvailable = MAX_TRACKS - tracks.length;

    Array.from(files).forEach((file) => {
      if (slotsAvailable > 0 && file.type.startsWith('video/')) {
        const objectUrl = URL.createObjectURL(file);
        newTracks.push({
          ...INITIAL_TRACK_STATE,
          id: Math.random().toString(36).substring(7),
          file,
          src: objectUrl,
          name: file.name,
          duration: 0,
          trimStart: 0,
          trimEnd: 0,
          format: 'mp4',
          isPlaying: false,
          progress: 0,
        } as VideoTrack);
        slotsAvailable--;
      }
    });

    if (newTracks.length > 0) {
      setTracks((prev) => [...prev, ...newTracks]);
    }
  }, [tracks]);

  const updateTrack = useCallback((id: string, updates: Partial<VideoTrack>) => {
    setTracks((prev) => prev.map(t => t.id === id ? { ...t, ...updates } : t));
  }, []);

  const removeTrack = useCallback((id: string) => {
    setTracks((prev) => {
      const trackToRemove = prev.find(t => t.id === id);
      if (trackToRemove) {
        URL.revokeObjectURL(trackToRemove.src);
      }
      return prev.filter(t => t.id !== id);
    });
  }, []);

  const removeAllTracks = () => {
    tracks.forEach(t => URL.revokeObjectURL(t.src));
    setTracks([]);
  };

  // 3. One-click Batch Export
  const handleBatchExport = async () => {
    if (tracks.length === 0) return;
    setIsBatchExporting(true);

    // Process sequentially to help browser handle multiple downloads
    for (let i = 0; i < tracks.length; i++) {
        const track = tracks[i];
        setBatchProgress(`Exporting ${i + 1}/${tracks.length}`);
        
        try {
            const { blob } = await trimVideo(track.src, track.trimStart, track.trimEnd);

            const startStr = track.trimStart.toFixed(1).replace('.', '_');
            const endStr = track.trimEnd.toFixed(1).replace('.', '_');
            const nameParts = track.name.split('.');
            const baseName = nameParts.slice(0, -1).join('.');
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

            // Small delay to prevent browser throttling downloads
            await new Promise(resolve => setTimeout(resolve, 800));
        } catch (e) {
            console.error(`Failed to export track ${track.name}`, e);
        }
    }

    setIsBatchExporting(false);
    setBatchProgress("");
  };

  return (
    <div className="flex h-screen w-screen bg-slate-950 text-slate-200 font-sans selection:bg-blue-500/30">
      <Sidebar 
        onUpload={handleUpload} 
        trackCount={tracks.length} 
        maxTracks={MAX_TRACKS}
      />

      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        {/* Background Grid Pattern */}
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-5 pointer-events-none"></div>
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950 via-slate-900/50 to-slate-950 pointer-events-none"></div>

        {/* Top Header */}
        <header className="h-16 border-b border-slate-900 px-8 flex items-center justify-between z-10 bg-slate-950/80 backdrop-blur-md">
            <div>
                <h1 className="text-xl font-bold text-white tracking-tight">Studio Workspace</h1>
                <p className="text-xs text-slate-500">Multitrack Processing Unit</p>
            </div>
            
            <div className="flex items-center gap-4">
                {tracks.length > 0 && (
                    <button 
                        onClick={removeAllTracks}
                        className="text-xs font-medium text-red-400 hover:text-red-300 flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-red-950/30 transition-colors"
                    >
                        <Trash2 size={14} />
                        Clear All
                    </button>
                )}
            </div>
        </header>

        {/* Workspace Content */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 z-10 scroll-smooth">
            {tracks.length === 0 ? (
                // Empty State
                <div className="h-full flex flex-col items-center justify-center border-2 border-dashed border-slate-800 rounded-3xl bg-slate-900/20">
                    <div className="w-20 h-20 bg-slate-900 rounded-2xl flex items-center justify-center mb-6 shadow-2xl shadow-blue-900/20 animate-bounce-slow">
                        <Plus className="text-slate-600" size={40} />
                    </div>
                    <h2 className="text-2xl font-bold text-slate-300 mb-2">Start Creating</h2>
                    <p className="text-slate-500 max-w-md text-center mb-8">
                        Upload up to 8 videos simultaneously. Edit, trim, and export each one independently with high fidelity.
                    </p>
                    <label className="px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-semibold shadow-lg shadow-blue-600/20 cursor-pointer transition-all hover:scale-105 active:scale-95 flex items-center gap-2">
                        <Plus size={18} />
                        <span>Select Videos</span>
                        <input 
                            type="file" 
                            multiple 
                            accept="video/*" 
                            className="hidden" 
                            onChange={(e) => handleUpload(e.target.files)} 
                        />
                    </label>
                </div>
            ) : (
                // Video Grid - Updated to 4 columns on large screens for 8 tracks
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 auto-rows-min pb-20">
                    {tracks.map((track) => (
                        <div key={track.id} className="h-[420px]">
                            <VideoSlot 
                                track={track} 
                                onUpdate={updateTrack} 
                                onRemove={removeTrack} 
                            />
                        </div>
                    ))}
                    
                    {/* Add More Slot (if available) */}
                    {tracks.length < MAX_TRACKS && (
                        <label className="h-[420px] border-2 border-dashed border-slate-800 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:border-slate-600 hover:bg-slate-900/30 transition-all group">
                             <div className="w-14 h-14 bg-slate-900 rounded-full flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-lg">
                                <Plus className="text-slate-500 group-hover:text-blue-400" size={24} />
                             </div>
                             <span className="text-sm font-medium text-slate-500 group-hover:text-slate-300">Add Video Track</span>
                             <input 
                                type="file" 
                                multiple 
                                accept="video/*" 
                                className="hidden" 
                                onChange={(e) => handleUpload(e.target.files)} 
                            />
                        </label>
                    )}
                </div>
            )}
        </div>
        
        {/* Floating Export All Button */}
        {tracks.length > 0 && (
            <button
                onClick={handleBatchExport}
                disabled={isBatchExporting}
                className="fixed bottom-8 right-8 z-50 h-14 px-6 bg-blue-600 hover:bg-blue-500 text-white rounded-full shadow-2xl shadow-blue-600/30 flex items-center gap-3 font-semibold transition-all hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed border border-blue-400/20"
            >
                {isBatchExporting ? (
                     <Loader2 className="animate-spin" size={20} />
                ) : (
                     <Download size={20} />
                )}
                <span>{isBatchExporting ? batchProgress : `Export All (${tracks.length})`}</span>
            </button>
        )}
      </main>
    </div>
  );
};

export default App;