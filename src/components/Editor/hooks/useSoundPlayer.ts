import { useState, useRef, useCallback, useEffect } from "react";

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
  const currentSoundRef = useRef<string | null>(null);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
        audioRef.current = null;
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
    setState((prev) => ({ ...prev, isGlobalMuted: muted }));
  }, []);

  const setGlobalVolume = useCallback((volume: number) => {
    setState((prev) => ({ ...prev, globalVolume: volume }));
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, []);

  const stopSound = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
      audioRef.current = null;
    }
    currentSoundRef.current = null;
    setState((prev) => ({ ...prev, playingSound: null }));
  }, []);

  const playSound = useCallback(
    async (soundFile: string) => {
      if (state.isGlobalMuted) return;

      // If the same sound is already playing, don't restart it
      if (
        currentSoundRef.current === soundFile &&
        audioRef.current &&
        !audioRef.current.paused
      ) {
        return;
      }

      try {
        // Stop any currently playing sound
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current.src = "";
          audioRef.current = null;
        }

        // Update refs and state immediately
        currentSoundRef.current = soundFile;
        setState((prev) => ({ ...prev, playingSound: soundFile }));

        // Create new audio element
        const audio = new Audio();
        audio.volume = state.globalVolume;
        audio.src = `${repositoryUrl}/${soundFile}`;
        audio.preload = "auto";

        // Store reference
        audioRef.current = audio;

        // Set up event listeners with current soundFile reference
        audio.addEventListener("ended", () => {
          // Only clear state if this is still the current sound
          if (currentSoundRef.current === soundFile) {
            currentSoundRef.current = null;
            setState((prev) => ({ ...prev, playingSound: null }));
          }
        });

        audio.addEventListener("error", (e) => {
          console.error("Failed to play sound:", soundFile, e);
          // Only clear state if this is still the current sound
          if (currentSoundRef.current === soundFile) {
            currentSoundRef.current = null;
            setState((prev) => ({ ...prev, playingSound: null }));
          }
        });

        // Play the audio
        await audio.play();
      } catch (error) {
        console.error("Error playing sound:", error);
        // Only clear state if this was the current sound
        if (currentSoundRef.current === soundFile) {
          currentSoundRef.current = null;
          setState((prev) => ({ ...prev, playingSound: null }));
        }
      }
    },
    [state.isGlobalMuted, state.globalVolume, repositoryUrl],
  );

  const toggleMute = useCallback(() => {
    setState((prev) => ({ ...prev, isGlobalMuted: !prev.isGlobalMuted }));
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
