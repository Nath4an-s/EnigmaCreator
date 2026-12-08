import { useState, useCallback, useEffect } from "react";

/** "door-open.mp3" -> "Door Open" */
export const getSoundDisplayName = (soundFile: string): string =>
  soundFile
    .replace(".mp3", "")
    .replace(".wav", "")
    .replace(".ogg", "")
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

/** Last path segment of a URL ("" when empty). */
export const getFilenameFromUrl = (url: string | undefined): string =>
  url ? url.split("/").pop() || "" : "";

/** Loads `sounds.json` from the repository and keeps the files that exist. */
export const useSoundLoader = (repositoryUrl: string) => {
  const [availableSounds, setAvailableSounds] = useState<string[]>([]);
  const [isLoadingSounds, setIsLoadingSounds] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadAvailableSounds = useCallback(async () => {
    setIsLoadingSounds(true);
    setLoadError(null);

    try {
      const response = await fetch(`${repositoryUrl}/sounds.json`);
      const soundFiles: string[] = await response.json();

      // Check all files in parallel, keeping the manifest order
      const exists = await Promise.all(
        soundFiles.map((soundFile) =>
          fetch(`${repositoryUrl}/${soundFile}`, { method: "HEAD" })
            .then((res) => res.ok)
            .catch(() => false),
        ),
      );
      const verifiedSounds = soundFiles.filter((_, i) => exists[i]);

      setAvailableSounds(verifiedSounds);
      if (verifiedSounds.length === 0) {
        setLoadError(
          "No sound files found in the repository. Please check the repository URL.",
        );
      }
    } catch (error) {
      console.error("Error loading sounds from repository:", error);
      setLoadError(
        "Failed to load sounds from repository. Please check your connection.",
      );
    } finally {
      setIsLoadingSounds(false);
    }
  }, [repositoryUrl]);

  useEffect(() => {
    loadAvailableSounds();
  }, [loadAvailableSounds]);

  return { availableSounds, isLoadingSounds, loadError, loadAvailableSounds };
};
