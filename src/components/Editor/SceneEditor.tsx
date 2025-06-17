import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useGameStore } from "../../stores/gameStore";
import { useCanvasInteraction } from "./hooks/useCanvasInteraction";
import { useObjectCreation } from "./hooks/useObjectCreation";

import { CanvasArea } from "./components/CanvasArea";
import { ObjectPropertiesPanel } from "./components/ObjectPropertiesPanel";

interface SceneEditorProps {
  sceneId: string;
  selectedTool: "select" | "rectangle" | "circle" | "drag";
  selectedObjectId?: string | null;
  onShowCreateScene?: () => void;
  isCreatingScene?: boolean;
  onObjectSelect?: (objectId: string | null) => void;
}

export const SceneEditor: React.FC<SceneEditorProps> = ({
  sceneId,
  selectedTool,
  selectedObjectId,
  onShowCreateScene,
  isCreatingScene = false,
  onObjectSelect,
}) => {
  const navigate = useNavigate();
  const { currentScene, deleteInteractiveObject, error, clearError } =
    useGameStore();

  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // Use our custom hooks
  const {
    selectedObject,
    isDrawing,
    startPos,
    currentPos,
    hasMoved,
    isDragging,
    draggedObject,
    isResizing,
    resizingObject,
    canvasRef,
    setSelectedObject,
    handleCanvasMouseDown,
    handleCanvasMouseMove,
    handleObjectMouseDown,
    handleObjectClick: hookHandleObjectClick,
    handleResizeMouseDown,
    finishDrawing,
  } = useCanvasInteraction(sceneId, selectedTool);

  const {
    isCreatingObject,
    localError,
    createObject,
    setLocalError,
    clearLocalError,
  } = useObjectCreation(sceneId);

  // Sync external selectedObjectId with internal state
  useEffect(() => {
    if (selectedObjectId && selectedObjectId !== selectedObject) {
      setSelectedObject(selectedObjectId);
      setIsPanelOpen(true);
    } else if (!selectedObjectId && selectedObject) {
      setSelectedObject(null);
      setIsPanelOpen(false);
    }
  }, [selectedObjectId, selectedObject]);

  // Enhanced object click handler that manages panel state
  const handleObjectClick = (objectId: string) => {
    hookHandleObjectClick(objectId);
    if (selectedTool === "select") {
      if (selectedObject === objectId && isPanelOpen) {
        setIsPanelOpen(false);
        setSelectedObject(null);
        onObjectSelect?.(null);
      } else {
        setSelectedObject(objectId);
        setIsPanelOpen(true);
        onObjectSelect?.(objectId);
      }
    }
  };

  // Enhanced mouse up handler for canvas that includes object creation
  const handleCanvasMouseUp = async (e: React.MouseEvent) => {
    if (
      !isDrawing ||
      !currentScene ||
      selectedTool === "select" ||
      selectedTool === "drag" ||
      isCreatingObject
    )
      return;

    // Only create object if user actually dragged (moved the mouse)
    if (!hasMoved) {
      finishDrawing();
      return;
    }

    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const endX = e.clientX - rect.left;
    const endY = e.clientY - rect.top;

    const success = await createObject(
      startPos,
      { x: endX, y: endY },
      selectedTool as "rectangle" | "circle",
    );

    if (success) {
      finishDrawing();
    }
  };

  // Keyboard event handler for delete
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Vérifier si on n'est pas dans un champ de texte
      const target = e.target as HTMLElement;
      const isInputField =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable;

      if (
        e.key === "Delete" &&
        selectedObject &&
        !showDeleteConfirm &&
        !isInputField
      ) {
        setShowDeleteConfirm(true);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedObject, showDeleteConfirm]);

  // Delete object handler
  const handleDeleteObject = async () => {
    if (!selectedObject) return;

    try {
      const success = await deleteInteractiveObject(selectedObject);
      if (success) {
        setSelectedObject(null);
        setIsPanelOpen(false);
        setShowDeleteConfirm(false);
        onObjectSelect?.(null);
      } else {
        setLocalError("Failed to delete object. Please try again.");
      }
    } catch (err) {
      setLocalError("An error occurred while deleting the object.");
      console.error("Error deleting object:", err);
    }
  };

  // Panel management
  const closePanel = () => {
    setIsPanelOpen(false);
    setSelectedObject(null);
    onObjectSelect?.(null);
  };

  // Early return if no scene
  if (!currentScene) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 dark:text-gray-400">
            Aucune scène sélectionnée
          </p>
        </div>
      </div>
    );
  }

  const displayError = error || localError;

  return (
    <div className="flex flex-col h-full">
      {/* Error Display */}
      {displayError && (
        <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 pb-4">
          <div className="text-red-600 dark:text-red-400 text-sm bg-red-50 dark:bg-red-900/20 p-2 rounded">
            {displayError}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Canvas Area */}
        <CanvasArea
          currentScene={currentScene}
          canvasRef={canvasRef}
          selectedTool={selectedTool}
          selectedObject={selectedObject}
          isDrawing={isDrawing}
          startPos={startPos}
          currentPos={currentPos}
          hasMoved={hasMoved}
          isDragging={isDragging}
          draggedObject={draggedObject}
          isResizing={isResizing}
          resizingObject={resizingObject}
          isCreatingObject={isCreatingObject || isCreatingScene}
          onCanvasMouseDown={handleCanvasMouseDown}
          onCanvasMouseMove={handleCanvasMouseMove}
          onCanvasMouseUp={handleCanvasMouseUp}
          onObjectMouseDown={handleObjectMouseDown}
          onObjectClick={handleObjectClick}
          onResizeMouseDown={handleResizeMouseDown}
        />

        {/* Properties Panel */}
        <div
          className={`bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 transition-all flex-shrink-0 overflow-hidden ${
            isPanelOpen ? "w-80" : "w-0"
          }`}
          style={{ zIndex: 10 }}
        >
          {selectedObject && (
            <ObjectPropertiesPanel
              objectId={selectedObject}
              onDelete={async () => {
                clearError();
                clearLocalError();
                const success = await deleteInteractiveObject(selectedObject);
                if (success) {
                  setSelectedObject(null);
                  setIsPanelOpen(false);
                  onObjectSelect?.(null);
                } else {
                  setLocalError("Failed to delete object. Please try again.");
                }
              }}
              onClose={closePanel}
            />
          )}
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      {showDeleteConfirm && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-sm w-full mx-4"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                handleDeleteObject();
              } else if (e.key === "Escape") {
                setShowDeleteConfirm(false);
              }
            }}
            tabIndex={0}
            ref={(el) => el?.focus()}
          >
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Supprimer l'objet
            </h3>
            <p className="text-gray-600 dark:text-gray-300 mb-6">
              êtes-vous sûr de vouloir supprimer cet objet ? Cette action ne
              peut pas être annulée.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteObject}
                className="px-4 py-2 bg-red-600 text-white hover:bg-red-700 rounded-lg transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
