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
  onObjectDeleteRequest?: (objectId: string) => void;
  onToolSelect?: (tool: "select" | "rectangle" | "circle" | "drag") => void;
  propertiesPanelStates?: {
    showBasic: boolean;
    showIdentifiers: boolean;
    showHoverColor: boolean;
    showAdvanced: boolean;
    showSound: boolean;
    showSprite: boolean;
    showConditional: boolean;
  };
  onPropertiesPanelStateChange?: {
    setShowBasic: (value: boolean) => void;
    setShowIdentifiers: (value: boolean) => void;
    setShowHoverColor: (value: boolean) => void;
    setShowAdvanced: (value: boolean) => void;
    setShowSound: (value: boolean) => void;
    setShowSprite: (value: boolean) => void;
    setShowConditional: (value: boolean) => void;
  };
}

export const SceneEditor: React.FC<SceneEditorProps> = ({
  sceneId,
  selectedTool,
  selectedObjectId,
  onShowCreateScene,
  isCreatingScene = false,
  onObjectSelect,
  onObjectDeleteRequest,
  onToolSelect,
  propertiesPanelStates,
  onPropertiesPanelStateChange,
}) => {
  const navigate = useNavigate();
  const { currentScene, deleteInteractiveObject, error, clearError } =
    useGameStore();

  const [isPanelOpen, setIsPanelOpen] = useState(false);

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
      // Auto-switch to select mode after object creation
      onToolSelect?.("select");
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
        !isInputField &&
        onObjectDeleteRequest
      ) {
        onObjectDeleteRequest(selectedObject);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedObject, onObjectDeleteRequest]);

  // Panel management
  const closePanel = () => {
    setIsPanelOpen(false);
    setSelectedObject(null);
    onObjectSelect?.(null);
  };

  // Early return if no scene
  if (!currentScene) {
    return (
      <div className="flex-1 flex items-center justify-center h-full">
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
              onDeleteRequest={() => onObjectDeleteRequest?.(selectedObject)}
              onClose={closePanel}
              propertiesPanelStates={propertiesPanelStates}
              onPropertiesPanelStateChange={onPropertiesPanelStateChange}
            />
          )}
        </div>
      </div>
    </div>
  );
};
