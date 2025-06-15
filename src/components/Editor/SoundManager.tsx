import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, Trash2, Plus, AlertCircle, Loader, ExternalLink, Check, X } from 'lucide-react';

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
  const [sounds, setSounds] = useState<SoundItem[]>([]);
  const [isGlobalMuted, setIsGlobalMuted] = useState(false);
  const [globalVolume, setGlobalVolume] = useState(0.5);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newSoundName, setNewSoundName] = useState('');
  const [newSoundUrl, setNewSoundUrl] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const audioRefs = useRef<Map<string, HTMLAudioElement>>(new Map());

  // Cleanup audio elements on unmount
  useEffect(() => {
    return () => {
      audioRefs.current.forEach(audio => {
        audio.pause();
        audio.src = '';
      });
      audioRefs.current.clear();
    };
  }, []);

  // Create and cache audio element
  const getAudioElement = useCallback((sound: SoundItem): HTMLAudioElement => {
    let audio = audioRefs.current.get(sound.id);
    
    if (!audio) {
      audio = new Audio();
      audio.preload = 'metadata';
      audio.volume = globalVolume;
      
      // Event listeners
      audio.addEventListener('loadstart', () => {
        setSounds(prev => prev.map(s => 
          s.id === sound.id ? { ...s, isLoading: true, error: null } : s
        ));
      });
      
      audio.addEventListener('canplaythrough', () => {
        setSounds(prev => prev.map(s => 
          s.id === sound.id ? { 
            ...s, 
            isLoading: false, 
            error: null,
            duration: audio?.duration 
          } : s
        ));
      });
      
      audio.addEventListener('error', () => {
        setSounds(prev => prev.map(s => 
          s.id === sound.id ? { 
            ...s, 
            isLoading: false, 
            error: 'Failed to load audio file',
            isPlaying: false 
          } : s
        ));
      });
      
      audio.addEventListener('ended', () => {
        setSounds(prev => prev.map(s => 
          s.id === sound.id ? { ...s, isPlaying: false } : s
        ));
      });
      
      audio.src = sound.url;
      audioRefs.current.set(sound.id, audio);
    }
    
    return audio;
  }, [globalVolume]);

  // Update volume for all audio elements
  useEffect(() => {
    audioRefs.current.forEach(audio => {
      audio.volume = isGlobalMuted ? 0 : globalVolume;
    });
  }, [globalVolume, isGlobalMuted]);

  // Validate audio URL
  const validateAudioUrl = useCallback(async (url: string): Promise<boolean> => {
    return new Promise((resolve) => {
      const audio = new Audio();
      const timeout = setTimeout(() => {
        audio.src = '';
        resolve(false);
      }, 5000); // 5 second timeout
      
      audio.addEventListener('canplaythrough', () => {
        clearTimeout(timeout);
        audio.src = '';
        resolve(true);
      });
      
      audio.addEventListener('error', () => {
        clearTimeout(timeout);
        audio.src = '';
        resolve(false);
      });
      
      audio.src = url;
    });
  }, []);

  // Add new sound
  const handleAddSound = useCallback(async () => {
    if (!newSoundName.trim() || !newSoundUrl.trim()) return;
    
    setIsValidating(true);
    
    try {
      const isValid = await validateAudioUrl(newSoundUrl);
      
      if (!isValid) {
        alert('Invalid audio URL or file cannot be loaded. Please check the URL and try again.');
        setIsValidating(false);
        return;
      }
      
      const newSound: SoundItem = {
        id: Date.now().toString(),
        name: newSoundName.trim(),
        url: newSoundUrl.trim(),
        isLoading: false,
        isPlaying: false,
        error: null,
      };
      
      setSounds(prev => [...prev, newSound]);
      setNewSoundName('');
      setNewSoundUrl('');
      setShowAddForm(false);
    } catch (error) {
      alert('Error validating audio URL. Please try again.');
    } finally {
      setIsValidating(false);
    }
  }, [newSoundName, newSoundUrl, validateAudioUrl]);

  // Play/pause sound
  const togglePlaySound = useCallback(async (sound: SoundItem) => {
    if (sound.error) return;
    
    const audio = getAudioElement(sound);
    
    try {
      if (sound.isPlaying) {
        audio.pause();
        setSounds(prev => prev.map(s => 
          s.id === sound.id ? { ...s, isPlaying: false } : s
        ));
      } else {
        // Pause all other sounds
        audioRefs.current.forEach((otherAudio, otherId) => {
          if (otherId !== sound.id) {
            otherAudio.pause();
          }
        });
        setSounds(prev => prev.map(s => ({ ...s, isPlaying: false })));
        
        // Play this sound
        audio.currentTime = 0;
        await audio.play();
        setSounds(prev => prev.map(s => 
          s.id === sound.id ? { ...s, isPlaying: true } : s
        ));
      }
    } catch (error) {
      console.error('Error playing sound:', error);
      setSounds(prev => prev.map(s => 
        s.id === sound.id ? { ...s, error: 'Playback failed', isPlaying: false } : s
      ));
    }
  }, [getAudioElement]);

  // Delete sound
  const handleDeleteSound = useCallback((soundId: string) => {
    const audio = audioRefs.current.get(soundId);
    if (audio) {
      audio.pause();
      audio.src = '';
      audioRefs.current.delete(soundId);
    }
    
    setSounds(prev => prev.filter(s => s.id !== soundId));
    setDeleteConfirm(null);
    
    // If this was the selected sound, clear selection
    const deletedSound = sounds.find(s => s.id === soundId);
    if (deletedSound && selectedSound === deletedSound.url) {
      onSoundSelect('');
    }
  }, [sounds, selectedSound, onSoundSelect]);

  // Select sound for use
  const handleSelectSound = useCallback((sound: SoundItem) => {
    if (sound.error) return;
    onSoundSelect(sound.url);
  }, [onSoundSelect]);

  // Format duration
  const formatDuration = (duration?: number): string => {
    if (!duration) return '';
    const minutes = Math.floor(duration / 60);
    const seconds = Math.floor(duration % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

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
          
          {/* Add Sound Button */}
          <button
            onClick={() => setShowAddForm(true)}
            className="flex items-center space-x-1 px-2 py-1 text-sm bg-primary-600 text-white rounded hover:bg-primary-700 transition-colors"
          >
            <Plus className="h-3 w-3" />
            <span>Add</span>
          </button>
        </div>
      </div>

      {/* Add Sound Form */}
      {showAddForm && (
        <div className="bg-gray-50 dark:bg-gray-700 p-4 rounded-lg border border-gray-200 dark:border-gray-600">
          <h5 className="font-medium text-gray-900 dark:text-white mb-3">Add New Sound</h5>
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Sound Name
              </label>
              <input
                type="text"
                value={newSoundName}
                onChange={(e) => setNewSoundName(e.target.value)}
                placeholder="Enter sound name..."
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Audio URL
              </label>
              <input
                type="url"
                value={newSoundUrl}
                onChange={(e) => setNewSoundUrl(e.target.value)}
                placeholder="https://example.com/sound.mp3"
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Supported formats: MP3, WAV, OGG. Use direct links to audio files.
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={handleAddSound}
                disabled={!newSoundName.trim() || !newSoundUrl.trim() || isValidating}
                className="flex items-center space-x-1 px-3 py-2 bg-primary-600 text-white rounded hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isValidating ? (
                  <>
                    <Loader className="h-4 w-4 animate-spin" />
                    <span>Validating...</span>
                  </>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Add Sound</span>
                  </>
                )}
              </button>
              <button
                onClick={() => {
                  setShowAddForm(false);
                  setNewSoundName('');
                  setNewSoundUrl('');
                }}
                className="flex items-center space-x-1 px-3 py-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
                <span>Cancel</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sound List */}
      <div className="space-y-2 max-h-60 overflow-y-auto">
        {sounds.length === 0 ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            <Volume2 className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No sounds added yet</p>
            <p className="text-xs">Click "Add" to add your first sound</p>
          </div>
        ) : (
          sounds.map((sound) => (
            <div
              key={sound.id}
              className={`flex items-center space-x-3 p-3 rounded-lg border transition-all ${
                selectedSound === sound.url
                  ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                  : 'border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 hover:border-gray-300 dark:hover:border-gray-500'
              }`}
            >
              {/* Play/Pause Button */}
              <button
                onClick={() => togglePlaySound(sound)}
                disabled={sound.isLoading || !!sound.error}
                className={`flex-shrink-0 p-2 rounded-full transition-colors ${
                  sound.error
                    ? 'bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400 cursor-not-allowed'
                    : sound.isLoading
                    ? 'bg-gray-100 dark:bg-gray-700 text-gray-400 cursor-not-allowed'
                    : sound.isPlaying
                    ? 'bg-orange-100 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 hover:bg-orange-200 dark:hover:bg-orange-900/30'
                    : 'bg-green-100 dark:bg-green-900/20 text-green-600 dark:text-green-400 hover:bg-green-200 dark:hover:bg-green-900/30'
                }`}
                title={sound.error ? sound.error : sound.isLoading ? 'Loading...' : sound.isPlaying ? 'Pause' : 'Play'}
              >
                {sound.isLoading ? (
                  <Loader className="h-4 w-4 animate-spin" />
                ) : sound.error ? (
                  <AlertCircle className="h-4 w-4" />
                ) : sound.isPlaying ? (
                  <Pause className="h-4 w-4" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
              </button>

              {/* Sound Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2">
                  <p className="font-medium text-gray-900 dark:text-white truncate">
                    {sound.name}
                  </p>
                  {sound.duration && (
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {formatDuration(sound.duration)}
                    </span>
                  )}
                </div>
                <div className="flex items-center space-x-2">
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                    {sound.url}
                  </p>
                  <a
                    href={sound.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary-600 dark:text-primary-400 hover:text-primary-700 dark:hover:text-primary-300"
                    title="Open in new tab"
                  >
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                {sound.error && (
                  <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                    {sound.error}
                  </p>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center space-x-1">
                {/* Select Button */}
                <button
                  onClick={() => handleSelectSound(sound)}
                  disabled={!!sound.error}
                  className={`px-2 py-1 text-xs rounded transition-colors ${
                    selectedSound === sound.url
                      ? 'bg-primary-600 text-white'
                      : sound.error
                      ? 'bg-gray-100 dark:bg-gray-700 text-gray-400 cursor-not-allowed'
                      : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                  }`}
                  title={selectedSound === sound.url ? 'Selected' : 'Select this sound'}
                >
                  {selectedSound === sound.url ? 'Selected' : 'Select'}
                </button>

                {/* Delete Button */}
                <button
                  onClick={() => setDeleteConfirm(sound.id)}
                  className="p-1 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/20 rounded transition-colors"
                  title="Delete sound"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-sm w-full p-6">
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2 bg-red-100 dark:bg-red-900/20 rounded-lg">
                <AlertCircle className="h-6 w-6 text-red-600 dark:text-red-400" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Delete Sound
              </h3>
            </div>
            
            <p className="text-gray-600 dark:text-gray-300 mb-6">
              Are you sure you want to delete this sound? This action cannot be undone.
            </p>
            
            <div className="flex items-center space-x-3">
              <button
                onClick={() => handleDeleteSound(deleteConfirm)}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                Delete
              </button>
              <button
                onClick={() => setDeleteConfirm(null)}
                className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};