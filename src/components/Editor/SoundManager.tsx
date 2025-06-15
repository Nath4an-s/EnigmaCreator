import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, Trash2, Plus, AlertCircle, Loader, ExternalLink, Check, X, RefreshCw } from 'lucide-react';

interface SoundItem {
  id: string;
  name: string;
  url: string;
  isLoading: boolean;
  isPlaying: boolean;
  error: string | null;
  duration?: number;
}

interface SoundManagerProps {
  onSoundSelect: (soundUrl: string) => void;
  selectedSound?: string;
  title: string;
}

export const SoundManager: React.FC<SoundManagerProps> = ({ onSoundSelect, selectedSound, title }) => {
  const [availableSounds, setAvailableSounds] = useState<string[]>([]);
  const [isLoadingSounds, setIsLoadingSounds] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isGlobalMuted, setIsGlobalMuted] = useState(false);
  const [globalVolume, setGlobalVolume] = useState(0.5);
  const [playingSound, setPlayingSound] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const GITHUB_REPO_URL = 'https://nath4an-s.github.io/soundboard-audio';

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
    };
  }, []);

  // Load available sounds from GitHub repository sounds.json
  const loadAvailableSounds = useCallback(async () => {
    setIsLoadingSounds(true);
    setLoadError(null);
    
    try {
      console.log('🎵 Loading sounds from GitHub repository...');
      
      // First try to load from sounds.json
      try {
        const response = await fetch(`${GITHUB_REPO_URL}/sounds.json`);
        if (response.ok) {
          const soundsData = await response.json();
          console.log('📋 Loaded sounds from sounds.json:', soundsData);
          
          if (Array.isArray(soundsData) && soundsData.length > 0) {
            setAvailableSounds(soundsData);
            console.log('✅ Successfully loaded', soundsData.length, 'sounds from sounds.json');
            setIsLoadingSounds(false);
            return;
          }
        }
      } catch (error) {
        console.log('⚠️ sounds.json not found, falling back to hardcoded list');
      }
      
      // Fallback to your actual sound files from the repository
      const soundFiles = [
        'anime-wow-sound-effect.mp3',
        'applepay.mp3',
        'bell-ringing-05.wav',
        'erro.mp3',
        'flashbanggg.mp3',
        'locked-doorknob-jiggle.mp3',
        'mission-success.mp3',
        'rizz-sound-effect.mp3'
      ];
      
      console.log('🔍 Verifying sound files exist...');
      
      // Verify which sounds actually exist
      const verifiedSounds: string[] = [];
      
      for (const soundFile of soundFiles) {
        try {
          const response = await fetch(`${GITHUB_REPO_URL}/${soundFile}`, { method: 'HEAD' });
          if (response.ok) {
            verifiedSounds.push(soundFile);
            console.log('✅ Verified:', soundFile);
          } else {
            console.log('❌ Not found:', soundFile);
          }
        } catch (error) {
          console.log('❌ Error checking:', soundFile);
        }
      }
      
      setAvailableSounds(verifiedSounds);
      console.log('🎯 Final verified sounds:', verifiedSounds);
      
      if (verifiedSounds.length === 0) {
        setLoadError('No sound files found in the repository. Please check the repository URL and ensure the files exist.');
      } else {
        console.log('✅ Successfully loaded', verifiedSounds.length, 'verified sounds');
      }
    } catch (error) {
      console.error('❌ Error loading sounds from repository:', error);
      setLoadError('Failed to load sounds from repository. Please check your connection and repository URL.');
    } finally {
      setIsLoadingSounds(false);
    }
  }, []);

  // Load sounds on component mount
  useEffect(() => {
    loadAvailableSounds();
  }, [loadAvailableSounds]);

  // Play sound preview
  const playSound = useCallback(async (soundFile: string) => {
    if (isGlobalMuted) return;
    
    try {
      // Stop current playing sound
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
      
      const audio = new Audio();
      audio.volume = globalVolume;
      audio.src = `${GITHUB_REPO_URL}/${soundFile}`;
      audioRef.current = audio;
      
      setPlayingSound(soundFile);
      console.log('🎵 Playing sound:', soundFile);
      
      audio.addEventListener('ended', () => {
        setPlayingSound(null);
        console.log('🔇 Sound ended:', soundFile);
      });
      
      audio.addEventListener('error', (e) => {
        setPlayingSound(null);
        console.error('❌ Failed to play sound:', soundFile, e);
      });
      
      await audio.play();
    } catch (error) {
      setPlayingSound(null);
      console.error('❌ Error playing sound:', soundFile, error);
    }
  }, [isGlobalMuted, globalVolume]);

  // Stop playing sound
  const stopSound = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
    }
    setPlayingSound(null);
  }, []);

  // Select sound for use
  const handleSelectSound = useCallback((soundFile: string) => {
    const fullUrl = `${GITHUB_REPO_URL}/${soundFile}`;
    console.log('🎯 Selecting sound:', fullUrl);
    onSoundSelect(fullUrl);
  }, [onSoundSelect]);

  // Clear selection
  const handleClearSelection = useCallback(() => {
    console.log('❌ Clearing sound selection');
    onSoundSelect('');
  }, [onSoundSelect]);

  // Get display name for sound file
  const getDisplayName = (soundFile: string): string => {
    return soundFile
      .replace('.mp3', '')
      .replace('.wav', '')
      .replace('.ogg', '')
      .split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  // Get sound category/type for better organization
  const getSoundCategory = (soundFile: string): string => {
    if (soundFile.includes('anime-wow') || soundFile.includes('rizz')) return 'Fun';
    if (soundFile.includes('mission-success') || soundFile.includes('applepay')) return 'Success';
    if (soundFile.includes('erro') || soundFile.includes('flashbang')) return 'Error';
    if (soundFile.includes('bell')) return 'Notification';
    if (soundFile.includes('locked') || soundFile.includes('doorknob')) return 'Lock';
    return 'General';
  };

  // Group sounds by category
  const groupedSounds = availableSounds.reduce((groups, soundFile) => {
    const category = getSoundCategory(soundFile);
    if (!groups[category]) {
      groups[category] = [];
    }
    groups[category].push(soundFile);
    return groups;
  }, {} as Record<string, string[]>);

  // Get selected sound filename from URL
  const getSelectedSoundFile = (): string | null => {
    if (!selectedSound) return null;
    const filename = selectedSound.split('/').pop();
    return availableSounds.find(sound => sound === filename) || null;
  };

  const selectedSoundFile = getSelectedSoundFile();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="font-medium text-gray-900 dark:text-white">{title}</h4>
        <div className="flex items-center space-x-2">
          {/* Global Volume Control */}
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setIsGlobalMuted(!isGlobalMuted)}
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
              onChange={(e) => setGlobalVolume(parseFloat(e.target.value))}
              className="w-16 h-2 bg-gray-200 dark:bg-gray-600 rounded-lg appearance-none cursor-pointer"
              title={`Volume: ${Math.round(globalVolume * 100)}%`}
            />
          </div>
          
          {/* Refresh Button */}
          <button
            onClick={loadAvailableSounds}
            disabled={isLoadingSounds}
            className="flex items-center space-x-1 px-2 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors disabled:opacity-50"
            title="Refresh sound list"
          >
            <RefreshCw className={`h-3 w-3 ${isLoadingSounds ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Repository Info */}
      <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg border border-blue-200 dark:border-blue-700">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-blue-800 dark:text-blue-200">
              🎵 GitHub Sound Repository
            </p>
            <p className="text-xs text-blue-600 dark:text-blue-400">
              {availableSounds.length} sounds loaded from: {GITHUB_REPO_URL}
            </p>
            <p className="text-xs text-blue-500 dark:text-blue-300 mt-1">
              📋 Using sounds.json manifest file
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

      {/* Current Selection Display */}
      {selectedSound && (
        <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded-lg border border-green-200 dark:border-green-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-green-800 dark:text-green-200">
                ✅ Current Selection
              </p>
              <p className="text-xs text-green-600 dark:text-green-400">
                {selectedSoundFile ? getDisplayName(selectedSoundFile) : 'Custom URL'}
              </p>
              <p className="text-xs text-green-500 dark:text-green-300 mt-1">
                {selectedSound}
              </p>
            </div>
            <div className="flex items-center space-x-2">
              {selectedSoundFile && (
                <button
                  onClick={() => playSound(selectedSoundFile)}
                  className="p-1 text-green-600 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-800/30 rounded transition-colors"
                  title="Preview selected sound"
                >
                  <Play className="h-4 w-4" />
                </button>
              )}
              <button
                onClick={handleClearSelection}
                className="p-1 text-green-600 dark:text-green-400 hover:bg-green-100 dark:hover:bg-green-800/30 rounded transition-colors"
                title="Clear selection"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Loading State */}
      {isLoadingSounds && (
        <div className="text-center py-8">
          <Loader className="h-8 w-8 animate-spin mx-auto mb-2 text-blue-600" />
          <p className="text-sm text-gray-600 dark:text-gray-400">Loading sounds from GitHub repository...</p>
          <p className="text-xs text-gray-500 dark:text-gray-500 mt-1">Checking sounds.json and verifying files...</p>
        </div>
      )}

      {/* Error State */}
      {loadError && (
        <div className="bg-red-50 dark:bg-red-900/20 p-3 rounded-lg border border-red-200 dark:border-red-700">
          <div className="flex items-center space-x-2">
            <AlertCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
            <p className="text-sm text-red-800 dark:text-red-200">{loadError}</p>
          </div>
          <button
            onClick={loadAvailableSounds}
            className="mt-2 text-sm text-red-600 dark:text-red-400 hover:underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Sound List by Category */}
      {!isLoadingSounds && !loadError && availableSounds.length > 0 && (
        <div className="space-y-4 max-h-80 overflow-y-auto pr-2">
          {Object.entries(groupedSounds).map(([category, sounds]) => (
            <div key={category} className="space-y-2">
              <h5 className="text-sm font-medium text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-gray-600 pb-1">
                {category} Sounds ({sounds.length})
              </h5>
              <div className="grid grid-cols-1 gap-2">
                {sounds.map((soundFile) => (
                  <div
                    key={soundFile}
                    className={`flex items-center space-x-3 p-3 rounded-lg border transition-all ${
                      selectedSoundFile === soundFile
                        ? 'border-green-500 bg-green-50 dark:bg-green-900/20'
                        : 'border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 hover:border-gray-300 dark:hover:border-gray-500'
                    }`}
                  >
                    {/* Play/Pause Button */}
                    <button
                      onClick={() => playingSound === soundFile ? stopSound() : playSound(soundFile)}
                      className={`flex-shrink-0 p-2 rounded-full transition-colors ${
                        playingSound === soundFile
                          ? 'bg-orange-100 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 hover:bg-orange-200 dark:hover:bg-orange-900/30'
                          : 'bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 hover:bg-blue-200 dark:hover:bg-blue-900/30'
                      }`}
                      title={playingSound === soundFile ? 'Stop' : 'Preview'}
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
                        {selectedSoundFile === soundFile && (
                          <span className="text-xs bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 px-2 py-0.5 rounded-full">
                            Selected
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {soundFile}
                      </p>
                    </div>

                    {/* Select Button */}
                    <button
                      onClick={() => handleSelectSound(soundFile)}
                      disabled={selectedSoundFile === soundFile}
                      className={`px-3 py-1 text-xs rounded transition-colors ${
                        selectedSoundFile === soundFile
                          ? 'bg-green-600 text-white cursor-default'
                          : 'bg-blue-600 text-white hover:bg-blue-700'
                      }`}
                      title={selectedSoundFile === soundFile ? 'Currently selected' : 'Select this sound'}
                    >
                      {selectedSoundFile === soundFile ? 'Selected' : 'Select'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!isLoadingSounds && !loadError && availableSounds.length === 0 && (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          <Volume2 className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">No sounds found in repository</p>
          <p className="text-xs">Make sure your GitHub repository contains audio files</p>
          <p className="text-xs mt-2">Expected files:</p>
          <div className="text-xs mt-1 space-y-1">
            <div>• sounds.json (manifest file)</div>
            <div>• *.mp3, *.wav audio files</div>
          </div>
        </div>
      )}
    </div>
  );
};