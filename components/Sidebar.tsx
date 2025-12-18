import React from 'react';
import { Upload, Film, LayoutGrid, Sliders, Github } from 'lucide-react';

interface SidebarProps {
  onUpload: (files: FileList | null) => void;
  trackCount: number;
  maxTracks: number;
}

const Sidebar: React.FC<SidebarProps> = ({ onUpload, trackCount, maxTracks }) => {
  return (
    <div className="w-16 md:w-64 bg-slate-950 border-r border-slate-900 flex flex-col items-center md:items-stretch py-6 z-20">
      {/* Brand */}
      <div className="px-4 mb-8 flex items-center gap-3 justify-center md:justify-start">
        <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center shadow-lg">
          <Film className="text-white" size={18} />
        </div>
        <span className="hidden md:block font-bold text-lg bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
          OmniClip
        </span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-2 px-2">
        <button className="w-full h-10 flex items-center gap-3 px-3 rounded-lg bg-slate-900 text-blue-400 font-medium transition-all">
          <LayoutGrid size={20} />
          <span className="hidden md:inline">Dashboard</span>
        </button>
        <button className="w-full h-10 flex items-center gap-3 px-3 rounded-lg hover:bg-slate-900/50 text-slate-400 hover:text-slate-200 transition-all">
          <Sliders size={20} />
          <span className="hidden md:inline">Settings</span>
        </button>
      </nav>

      {/* Upload Area */}
      <div className="px-4 mb-6">
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-center relative overflow-hidden group hover:border-blue-500/50 transition-colors">
            <input 
                type="file" 
                multiple 
                accept="video/*"
                onChange={(e) => onUpload(e.target.files)}
                className="absolute inset-0 opacity-0 cursor-pointer z-10"
                disabled={trackCount >= maxTracks}
            />
            <div className="flex flex-col items-center gap-2 text-slate-400 group-hover:text-slate-200 transition-colors">
                <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Upload size={20} />
                </div>
                <div className="hidden md:block">
                    <p className="text-xs font-semibold">Upload Videos</p>
                    <p className="text-[10px] text-slate-500 mt-1">
                        {trackCount >= maxTracks ? 'Max tracks reached' : 'MP4, MOV supported'}
                    </p>
                </div>
            </div>
            {trackCount >= maxTracks && (
                <div className="absolute inset-0 bg-slate-950/80 flex items-center justify-center text-xs text-red-400 font-medium">
                    Limit Reached
                </div>
            )}
        </div>
      </div>
      
      {/* Stats */}
      <div className="hidden md:block px-6 pb-4">
        <div className="flex justify-between text-xs text-slate-500 mb-2">
            <span>Active Slots</span>
            <span className={trackCount === maxTracks ? 'text-red-400' : 'text-blue-400'}>
                {trackCount}/{maxTracks}
            </span>
        </div>
        <div className="w-full h-1 bg-slate-900 rounded-full overflow-hidden">
            <div 
                className="h-full bg-gradient-to-r from-blue-600 to-purple-600 transition-all duration-500"
                style={{ width: `${(trackCount / maxTracks) * 100}%` }}
            ></div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;