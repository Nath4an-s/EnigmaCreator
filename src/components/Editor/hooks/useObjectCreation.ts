import { useState, useCallback } from "react";
import { useGameStore } from "../../../stores/gameStore";
import { InteractiveObject } from "../../../types";

interface ObjectCreationState {
  isCreatingObject: boolean;
  localError: string;
}

export const useObjectCreation = (sceneId: string) => {
  const { currentScene, addInteractiveObject, clearError } = useGameStore();

  const [state, setState] = useState<ObjectCreationState>({
    isCreatingObject: false,
    localError: "",
  });

  const setLocalError = useCallback((error: string) => {
    setState((prev) => ({ ...prev, localError: error }));
  }, []);

  const createObject = useCallback(
    async (
      startPos: { x: number; y: number },
      endPos: { x: number; y: number },
      selectedTool: "rectangle" | "circle",
    ) => {
      if (!currentScene) return false;

      let width = Math.abs(endPos.x - startPos.x);
      let height = Math.abs(endPos.y - startPos.y);

      // Ensure minimum size of 20x20 pixels (same as resize minimum)
      width = Math.max(20, width);
      height = Math.max(20, height);

      setLocalError("");
      clearError();
      setState((prev) => ({ ...prev, isCreatingObject: true }));

      const newObject: Omit<InteractiveObject, "id" | "sceneId"> = {
        type: "clickable",
        x: Math.round(Math.min(startPos.x, endPos.x)),
        y: Math.round(Math.min(startPos.y, endPos.y)),
        width: Math.round(width),
        height: Math.round(height),
        shape: selectedTool,
        properties: {
          name: `Objet ${currentScene.interactiveObjects.length + 1}`,
          actionType: "message",
          dialogText: "Hello! This is an interactive object.",
        },
        conditions: {},
      };

      try {
        const success = await addInteractiveObject(sceneId, newObject);
        if (!success) {
          setLocalError("Failed to create object. Please try again.");
          return false;
        }
        return true;
      } catch (err) {
        setLocalError("Network error. Please check your connection.");
        return false;
      } finally {
        setState((prev) => ({ ...prev, isCreatingObject: false }));
      }
    },
    [currentScene, sceneId, addInteractiveObject, clearError],
  );

  const clearLocalError = useCallback(() => {
    setState((prev) => ({ ...prev, localError: "" }));
  }, []);

  return {
    isCreatingObject: state.isCreatingObject,
    localError: state.localError,
    createObject,
    setLocalError,
    clearLocalError,
  };
};
