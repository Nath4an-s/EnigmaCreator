import React from "react";
import { AlertCircle, Loader, Volume2, ExternalLink } from "lucide-react";
import { useSoundLoader } from "./hooks/useSoundLoader";
import { useSoundPlayer } from "./hooks/useSoundPlayer";
import { SoundControls } from "./components/SoundControls";
import { SoundList } from "./components/SoundList";

interface SoundManagerProps {
  onSoundSelect: (soundUrl: string) => void;
  selectedSound?: string;
  title: string;
}

export const SoundManager: React.FC<SoundManagerProps> = ({
  onSoundSelect,
  selectedSound,
  title,
}) => {
  const GITHUB_REPO_URL = "https://nath4an-s.github.io/soundboard-audio";

  const {
    availableSounds,
    isLoadingSounds,
    loadError,
    loadAvailableSounds,
    getDisplayName,
    getFilenameFromUrl,
  } = useSoundLoader(GITHUB_REPO_URL);

  const {
    isGlobalMuted,
    globalVolume,
    playingSound,
    setGlobalVolume,
    toggleMute,
    playSound,
    stopSound,
  } = useSoundPlayer(GITHUB_REPO_URL);

  const handleSelectSound = (soundFile: string) => {
    const fullUrl = `${GITHUB_REPO_URL}/${soundFile}`;
    console.log("🎯 Selecting sound:", fullUrl);
    onSoundSelect(fullUrl);
  };

  const handleClearSelection = () => {
    console.log("❌ Clearing sound selection");
    onSoundSelect("");
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="font-medium text-gray-900 dark:text-white">{title}</h4>
        <SoundControls
          isGlobalMuted={isGlobalMuted}
          globalVolume={globalVolume}
          isLoadingSounds={isLoadingSounds}
          onToggleMute={toggleMute}
          onVolumeChange={setGlobalVolume}
          onRefresh={loadAvailableSounds}
        />
      </div>

      {/* Repository Info */}
      <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg border border-blue-200 dark:border-blue-700">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-blue-800 dark:text-blue-200">
              🎵 Répertoire de sons
            </p>
            <p className="text-xs text-blue-600 dark:text-blue-400">
              Chargement des sons depuis : {GITHUB_REPO_URL}
            </p>
          </div>
          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 dark:text-blue-400 hover:underline"
            title="Open repository"
          >
            <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </div>

      {/* Loading State */}
      {isLoadingSounds && (
        <div className="text-center py-8">
          <Loader className="h-8 w-8 animate-spin mx-auto mb-2 text-blue-600" />
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Loading sounds from repository...
          </p>
        </div>
      )}

      {/* Error State */}
      {loadError && (
        <div className="bg-red-50 dark:bg-red-900/20 p-3 rounded-lg border border-red-200 dark:border-red-700">
          <div className="flex items-center space-x-2">
            <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
            <p className="text-sm text-red-800 dark:text-red-200">
              {loadError}
            </p>
          </div>
          <button
            onClick={loadAvailableSounds}
            className="mt-2 text-sm text-red-600 dark:text-red-400 hover:underline"
          >
            Essayer de nouveau
          </button>
        </div>
      )}

      {/* Sound List */}
      {!isLoadingSounds && !loadError && availableSounds.length > 0 && (
        <SoundList
          availableSounds={availableSounds}
          selectedSound={selectedSound}
          playingSound={playingSound}
          repositoryUrl={GITHUB_REPO_URL}
          getDisplayName={getDisplayName}
          onSoundSelect={handleSelectSound}
          onPlaySound={playSound}
          onStopSound={stopSound}
          onClearSelection={handleClearSelection}
        />
      )}

      {/* Empty State */}
      {!isLoadingSounds && !loadError && availableSounds.length === 0 && (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          <Volume2 className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">Pas de sons disponibles dans ce répertoire</p>
          <p className="text-xs">
            Assurez-vous que votre dépôt GitHub contient des fichiers audio
          </p>
        </div>
      )}
    </div>
  );
};
