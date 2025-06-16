import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, AlertCircle, Loader, ExternalLink, X, RefreshCw } from 'lucide-react';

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

  // Load available sounds from GitHub repository
  const loadAvailableSounds = useCallback(async () => {
    setIsLoadingSounds(true);
    setLoadError(null);
    
    try {
      const response = await fetch(`${GITHUB_REPO_URL}/sounds.json`);
      const soundFiles = await response.json();
      
      // Verify which sounds actually exist
      const verifiedSounds: string[] = [];
      
      for (const soundFile of soundFiles) {
        try {
          const response = await fetch(`${GITHUB_REPO_URL}/${soundFile}`, { method: 'HEAD' });
          if (response.ok) {
            verifiedSounds.push(soundFile);
          }
        } catch (error) {
          // Sound file doesn't exist, skip it
          console.debug(`Sound file ${soundFile} not found`);
        }
      }
      
      setAvailableSounds(verifiedSounds);
      
      if (verifiedSounds.length === 0) {
        setLoadError('No sound files found in the repository. Please check the repository URL.');
      }
    } catch (error) {
      console.error('Error loading sounds from repository:', error);
      setLoadError('Failed to load sounds from repository. Please check your connection.');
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
      // Set volume before starting playback
      audio.volume = globalVolume;
      audio.src = `${GITHUB_REPO_URL}/${soundFile}`;
      
      // Store reference to audio element
      audioRef.current = audio;
      
      setPlayingSound(soundFile);
      
      audio.addEventListener('ended', () => {
        setPlayingSound(null);
      });
      
      audio.addEventListener('error', (e) => {
        setPlayingSound(null);
        console.error('Failed to play sound:', soundFile, e);
      });
      
      // Add volume change listener
      audio.addEventListener('volumechange', () => {
        console.log('Volume changed to:', audio.volume);
      });
      
      await audio.play();
    } catch (error) {
      setPlayingSound(null);
      console.error('Error playing sound:', error);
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

  // Add this helper function to get the filename from the full URL
  const getFilenameFromUrl = (url: string | undefined): string => {
    if (!url) return '';
    const parts = url.split('/');
    return parts[parts.length - 1];
  };

  // Add this effect to handle volume changes
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = globalVolume;
    }
  }, [globalVolume]);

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
              onChange={(e) => {
                const newVolume = parseFloat(e.target.value);
                setGlobalVolume(newVolume);
                // Update current audio element volume immediately
                if (audioRef.current) {
                  audioRef.current.volume = newVolume;
                }
              }}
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
            <span>Actualiser</span>
          </button>
        </div>
      </div>

      {/* Repository Info */}
      <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg border border-blue-200 dark:border-blue-700">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-blue-800 dark:text-blue-200">
              🎵 R&eacute;pertoire de sons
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

      {/* Current Selection Display */}
      {selectedSound && (
        <div className="bg-green-50 dark:bg-green-900/20 p-3 rounded-lg border border-green-200 dark:border-green-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-green-800 dark:text-green-200">
                ✅ S&eacute;lection actuelle
              </p>
              <p className="text-xs text-green-600 dark:text-green-400">
                {getFilenameFromUrl(selectedSound) ? 
                  getDisplayName(getFilenameFromUrl(selectedSound)) : 
                  'Custom URL'}
              </p>
            </div>
            <div className="flex items-center space-x-2">
              {getFilenameFromUrl(selectedSound) && (
                <button
                  onClick={() => playSound(getFilenameFromUrl(selectedSound))}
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
          <p className="text-sm text-gray-600 dark:text-gray-400">Loading sounds from repository...</p>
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
            Essayer de nouveau
          </button>
        </div>
      )}

      {/* Sound List - Modified to show all sounds without categories */}
      {!isLoadingSounds && !loadError && availableSounds.length > 0 && (
        <div className="sounds-container">
          <h2 className="font-medium text-gray-900 dark:text-white mb-4">Available Sounds</h2>
          <div className="space-y-4 max-h-80 overflow-y-auto pr-2" id="soundsList">
            <div className="grid grid-cols-1 gap-2">
              {availableSounds.map((soundFile) => (
                <div
                  key={soundFile}
                  className={`flex items-center space-x-3 p-3 rounded-lg border transition-all ${
                    selectedSound === `${GITHUB_REPO_URL}/${soundFile}`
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
                      {selectedSound === `${GITHUB_REPO_URL}/${soundFile}` && (
                        <span className="text-xs bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 px-2 py-0.5 rounded-full">
                          S&eacute;lectionn&eacute;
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
                    disabled={selectedSound === `${GITHUB_REPO_URL}/${soundFile}`}
                    className={`px-3 py-1 text-xs rounded transition-colors ${
                      selectedSound === `${GITHUB_REPO_URL}/${soundFile}`
                        ? 'bg-green-600 text-white cursor-default'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                    title={selectedSound === `${GITHUB_REPO_URL}/${soundFile}` ? 'Currently selected' : 'Select this sound'}
                  >
                    {selectedSound === `${GITHUB_REPO_URL}/${soundFile}` ? 'Selected' : 'Select'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!isLoadingSounds && !loadError && availableSounds.length === 0 && (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          <Volume2 className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">Pas de sons disponibles dans ce r&eacute;pertoire</p>
          <p className="text-xs">Assurez-vous que votre d&eacute;p&ocirc;t GitHub contient des fichiers audio</p>
        </div>
      )}
    </div>
  );
}

export class SoundManagerLegacy {
    private sounds: string[] = [];
    private audioContext: AudioContext | null = null;

    async initialize(): Promise<void> {
        try {
            const response = await fetch('sounds/sounds.json');
            this.sounds = await response.json();
            this.createSoundElements();
        } catch (error) {
            console.error('Failed to load sounds:', error);
        }
    }

    private createSoundElements(): void {
        const soundsListElement = document.getElementById('soundsList');
        if (!soundsListElement) return;

        this.sounds.forEach(sound => {
            const soundElement = document.createElement('div');
            soundElement.className = 'sound-item';
            
            const button = document.createElement('button');
            button.className = 'sound-button';
            button.textContent = sound.replace('.mp3', '').replace('.wav', '');
            button.addEventListener('click', () => this.playSound(sound));
            
            soundElement.appendChild(button);
            soundsListElement.appendChild(soundElement);
        });
    }

    private async playSound(fileName: string): Promise<void> {
        try {
            if (!this.audioContext) {
                this.audioContext = new AudioContext();
            }

            const response = await fetch(`sounds/${fileName}`);
            const arrayBuffer = await response.arrayBuffer();
            const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
            
            const source = this.audioContext.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(this.audioContext.destination);
            source.start();
        } catch (error) {
            console.error('Error playing sound:', error);
        }
    }
}