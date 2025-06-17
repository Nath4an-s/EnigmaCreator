import { useState, useCallback, useEffect } from 'react';

interface SoundLoaderState {
  availableSounds: string[];
  isLoadingSounds: boolean;
  loadError: string | null;
}

export const useSoundLoader = (repositoryUrl: string) => {
  const [state, setState] = useState<SoundLoaderState>({
    availableSounds: [],
    isLoadingSounds: false,
    loadError: null,
  });

  const loadAvailableSounds = useCallback(async () => {
    setState(prev => ({
      ...prev,
      isLoadingSounds: true,
      loadError: null,
    }));

    try {
      const response = await fetch(`${repositoryUrl}/sounds.json`);
      const soundFiles = await response.json();

      // Verify which sounds actually exist
      const verifiedSounds: string[] = [];

      for (const soundFile of soundFiles) {
        try {
          const response = await fetch(`${repositoryUrl}/${soundFile}`, { method: 'HEAD' });
          if (response.ok) {
            verifiedSounds.push(soundFile);
          }
        } catch (error) {
          // Sound file doesn't exist, skip it
          console.debug(`Sound file ${soundFile} not found`);
        }
      }

      setState(prev => ({
        ...prev,
        availableSounds: verifiedSounds,
        loadError: verifiedSounds.length === 0
          ? 'No sound files found in the repository. Please check the repository URL.'
          : null,
      }));

    } catch (error) {
      console.error('Error loading sounds from repository:', error);
      setState(prev => ({
        ...prev,
        loadError: 'Failed to load sounds from repository. Please check your connection.',
      }));
    } finally {
      setState(prev => ({
        ...prev,
        isLoadingSounds: false,
      }));
    }
  }, [repositoryUrl]);

  // Load sounds on component mount
  useEffect(() => {
    loadAvailableSounds();
  }, [loadAvailableSounds]);

  const getDisplayName = useCallback((soundFile: string): string => {
    return soundFile
      .replace('.mp3', '')
      .replace('.wav', '')
      .replace('.ogg', '')
      .split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }, []);

  const getFilenameFromUrl = useCallback((url: string | undefined): string => {
    if (!url) return '';
    const parts = url.split('/');
    return parts[parts.length - 1];
  }, []);

  return {
    availableSounds: state.availableSounds,
    isLoadingSounds: state.isLoadingSounds,
    loadError: state.loadError,
    loadAvailableSounds,
    getDisplayName,
    getFilenameFromUrl,
  };
};
