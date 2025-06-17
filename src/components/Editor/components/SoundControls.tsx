import React from 'react';
import { Volume2, VolumeX, RefreshCw } from 'lucide-react';

interface SoundControlsProps {
  isGlobalMuted: boolean;
  globalVolume: number;
  isLoadingSounds: boolean;
  onToggleMute: () => void;
  onVolumeChange: (volume: number) => void;
  onRefresh: () => void;
}

export const SoundControls: React.FC<SoundControlsProps> = ({
  isGlobalMuted,
  globalVolume,
  isLoadingSounds,
  onToggleMute,
  onVolumeChange,
  onRefresh,
}) => {
  return (
    <div className="flex items-center space-x-2">
      {/* Global Volume Control */}
      <div className="flex items-center space-x-2">
        <button
          onClick={onToggleMute}
          className="p-1 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white transition-colors"
          title={isGlobalMuted ? 'Unmute' : 'Mute'}
        >
          {isGlobalMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
        <input
          type="range"
          min="0"
          max="1"
          step="0.1"
          value={globalVolume}
          onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
          className="w-16 h-2 bg-gray-200 dark:bg-gray-600 rounded-lg appearance-none cursor-pointer"
          title={`Volume: ${Math.round(globalVolume * 100)}%`}
        />
      </div>

      {/* Refresh Button */}
      <button
        onClick={onRefresh}
        disabled={isLoadingSounds}
        className="flex items-center space-x-1 px-2 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors disabled:opacity-50"
        title="Refresh sound list"
      >
        <RefreshCw className={`h-3 w-3 ${isLoadingSounds ? 'animate-spin' : ''}`} />
        <span>Actualiser</span>
      </button>
    </div>
  );
};
