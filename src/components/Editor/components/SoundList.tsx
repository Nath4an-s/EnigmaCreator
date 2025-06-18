import React, { useState, useMemo } from "react";
import { Play, Pause, X, Search } from "lucide-react";

interface SoundListProps {
  availableSounds: string[];
  selectedSound?: string;
  playingSound: string | null;
  repositoryUrl: string;
  getDisplayName: (soundFile: string) => string;
  onSoundSelect: (soundFile: string) => void;
  onPlaySound: (soundFile: string) => void;
  onStopSound: () => void;
  onClearSelection: () => void;
}

export const SoundList: React.FC<SoundListProps> = ({
  availableSounds,
  selectedSound,
  playingSound,
  repositoryUrl,
  getDisplayName,
  onSoundSelect,
  onPlaySound,
  onStopSound,
  onClearSelection,
}) => {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredSounds = useMemo(() => {
    if (!searchQuery) return availableSounds;
    const query = searchQuery.toLowerCase();
    return availableSounds.filter((sound) => {
      const displayName = getDisplayName(sound).toLowerCase();
      const fileName = sound.toLowerCase();

      // Vérifie d'abord si le nom commence par la recherche
      const startsWithQuery =
        displayName.startsWith(query) || fileName.startsWith(query);

      // Si ce n'est pas le cas, vérifie si le nom contient la recherche
      const containsQuery =
        displayName.includes(query) || fileName.includes(query);

      return startsWithQuery || containsQuery;
    });
  }, [availableSounds, searchQuery, getDisplayName]);

  const getFilenameFromUrl = (url: string | undefined): string => {
    if (!url) return "";
    const parts = url.split("/");
    return parts[parts.length - 1];
  };

  return (
    <div className="sounds-container">
      <h2 className="font-medium text-gray-900 dark:text-white mb-4">
        Available Sounds
      </h2>

      {/* Search Bar */}
      <div className="relative mb-4">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-4 w-4 text-gray-400" />
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Rechercher un son..."
          className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400"
        />
      </div>

      {/* Current Selection Display */}
      {selectedSound && (
        <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded-lg border border-green-200 dark:border-green-700 mb-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-green-800 dark:text-green-200">
                ✅ Sélection actuelle
              </p>
              <p className="text-xs text-green-600 dark:text-green-400">
                {getFilenameFromUrl(selectedSound)
                  ? getDisplayName(getFilenameFromUrl(selectedSound))
                  : "Custom URL"}
              </p>
            </div>
            <div className="flex items-center space-x-2">
              {getFilenameFromUrl(selectedSound) && (
                <button
                  onClick={() => {
                    const filename = getFilenameFromUrl(selectedSound);
                    if (playingSound === filename) {
                      onStopSound();
                    } else {
                      onPlaySound(filename);
                    }
                  }}
                  className={`p-1 rounded transition-colors ${
                    playingSound === getFilenameFromUrl(selectedSound)
                      ? "text-orange-600 dark:text-orange-400 hover:bg-orange-100 dark:hover:bg-orange-800/30"
                      : "text-green-600 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-800/30"
                  }`}
                  title={
                    playingSound === getFilenameFromUrl(selectedSound)
                      ? "Stop sound"
                      : "Play sound preview"
                  }
                >
                  {playingSound === getFilenameFromUrl(selectedSound) ? (
                    <Pause className="h-4 w-4" />
                  ) : (
                    <Play className="h-4 w-4" />
                  )}
                </button>
              )}
              <button
                onClick={onClearSelection}
                className="p-1 text-green-600 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-800/30 rounded transition-colors"
                title="Clear selection"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sound List */}
      <div className="space-y-4 max-h-80 overflow-y-auto pr-2" id="soundsList">
        <div className="grid grid-cols-1 gap-2">
          {filteredSounds.map((soundFile) => (
            <div
              key={soundFile}
              className={`flex items-center space-x-3 p-3 rounded-lg border transition-all ${
                selectedSound === `${repositoryUrl}/${soundFile}`
                  ? "border-green-500 bg-green-50 dark:bg-green-900/20"
                  : "border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 hover:border-gray-300 dark:hover:border-gray-500"
              }`}
            >
              {/* Play/Pause Button */}
              <button
                onClick={() => {
                  if (playingSound === soundFile) {
                    onStopSound();
                  } else {
                    onPlaySound(soundFile);
                  }
                }}
                className={`flex-shrink-0 p-2 rounded-full transition-all duration-200 ${
                  playingSound === soundFile
                    ? "bg-orange-100 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 hover:bg-orange-200 dark:hover:bg-orange-900/30 scale-110"
                    : "bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 hover:bg-blue-200 dark:hover:bg-blue-900/30"
                }`}
                title={playingSound === soundFile ? "Stop sound" : "Play sound"}
              >
                {playingSound === soundFile ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
              </button>

              {/* Sound Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2">
                  <p className="font-medium text-gray-900 dark:text-white">
                    {getDisplayName(soundFile)}
                  </p>
                  {selectedSound === `${repositoryUrl}/${soundFile}` && (
                    <span className="text-xs bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 px-2 py-0.5 rounded-full">
                      Sélectionné
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {soundFile}
                </p>
              </div>

              {/* Select Button */}
              <button
                onClick={() => onSoundSelect(soundFile)}
                disabled={selectedSound === `${repositoryUrl}/${soundFile}`}
                className={`px-3 py-1 text-xs rounded transition-colors ${
                  selectedSound === `${repositoryUrl}/${soundFile}`
                    ? "bg-green-600 text-white cursor-default"
                    : "bg-blue-600 text-white hover:bg-blue-700"
                }`}
                title={
                  selectedSound === `${repositoryUrl}/${soundFile}`
                    ? "Currently selected"
                    : "Select this sound"
                }
              >
                {selectedSound === `${repositoryUrl}/${soundFile}`
                  ? "Selected"
                  : "Select"}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
