import { useState, useRef, useCallback, useEffect } from 'react';

interface SoundPlayerState {
  isGlobalMuted: boolean;
  globalVolume: number;
  playingSound: string | null;
}

export const useSoundPlayer = (repositoryUrl: string) => {
  const [state, setState] = useState<SoundPlayerState>({
    isGlobalMuted: false,
    globalVolume: 0.5,
    playingSound: null,
  });

  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }
    };
  }, []);

  // Update volume when globalVolume changes
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = state.globalVolume;
    }
  }, [state.globalVolume]);

  const setGlobalMuted = useCallback((muted: boolean) => {
    setState(prev => ({ ...prev, isGlobalMuted: muted }));
  }, []);

  const setGlobalVolume = useCallback((volume: number) => {
    setState(prev => ({ ...prev, globalVolume: volume }));
    // Update current audio element volume immediately
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, []);

  const playSound = useCallback(async (soundFile: string) => {
    if (state.isGlobalMuted) return;

    try {
      // Stop current playing sound
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
      }

      const audio = new Audio();
      // Set volume before starting playback
      audio.volume = state.globalVolume;
      audio.src = `${repositoryUrl}/${soundFile}`;

      // Store reference to audio element
      audioRef.current = audio;

      setState(prev => ({ ...prev, playingSound: soundFile }));

      audio.addEventListener('ended', () => {
        setState(prev => ({ ...prev, playingSound: null }));
      });

      audio.addEventListener('error', (e) => {
        setState(prev => ({ ...prev, playingSound: null }));
        console.error('Failed to play sound:', soundFile, e);
      });

      // Add volume change listener
      audio.addEventListener('volumechange', () => {
        console.log('Volume changed to:', audio.volume);
      });

      await audio.play();
    } catch (error) {
      setState(prev => ({ ...prev, playingSound: null }));
      console.error('Error playing sound:', error);
    }
  }, [state.isGlobalMuted, state.globalVolume, repositoryUrl]);

  const stopSound = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
    }
    setState(prev => ({ ...prev, playingSound: null }));
  }, []);

  const toggleMute = useCallback(() => {
    setState(prev => ({ ...prev, isGlobalMuted: !prev.isGlobalMuted }));
  }, []);

  return {
    isGlobalMuted: state.isGlobalMuted,
    globalVolume: state.globalVolume,
    playingSound: state.playingSound,
    setGlobalMuted,
    setGlobalVolume,
    toggleMute,
    playSound,
    stopSound,
  };
};
