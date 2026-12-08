import React, { useState, useEffect } from "react";
import { useGameStore } from "../../stores/gameStore";
import { useCanvasInteraction } from "./hooks/useCanvasInteraction";
import { useObjectCreation } from "./hooks/useObjectCreation";
import { CanvasArea } from "./components/CanvasArea";
import { ObjectPropertiesPanel } from "./components/ObjectPropertiesPanel";
import type { EditorTool, PanelSection, PanelStates } from "../../types";

interface SceneEditorProps {
  sceneId: string;
  selectedTool: EditorTool;
  selectedObjectId: string | null;
  isCreatingScene: boolean;
  onObjectSelect: (objectId: string | null) => void;
  onObjectDeleteRequest: (objectId: string) => void;
  onToolSelect: (tool: EditorTool) => void;
  panelStates: PanelStates;
  onPanelToggle: (section: PanelSection) => void;
}

export const SceneEditor: React.FC<SceneEditorProps> = ({
  sceneId,
  selectedTool,
  selectedObjectId,
  isCreatingScene,
  onObjectSelect,
  onObjectDeleteRequest,
  onToolSelect,
  panelStates,
  onPanelToggle,
}) => {
  const { currentScene, error } = useGameStore();
  const [isPanelOpen, setIsPanelOpen] = useState(false);

  const {
    selectedObject,
    isDrawing,
    startPos,
    currentPos,
    hasMoved,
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
  } = useCanvasInteraction(selectedTool);

  const { isCreatingObject, localError, createObject } =
    useObjectCreation(sceneId);

  // Sync the selection coming from the parent (scene list) with the canvas
  useEffect(() => {
    if (selectedObjectId && selectedObjectId !== selectedObject) {
      setSelectedObject(selectedObjectId);
      setIsPanelOpen(true);
    } else if (!selectedObjectId && selectedObject) {
      setSelectedObject(null);
      setIsPanelOpen(false);
    }
  }, [selectedObjectId, selectedObject, setSelectedObject]);

  const selectObject = (objectId: string | null) => {
    setSelectedObject(objectId);
    setIsPanelOpen(!!objectId);
    onObjectSelect(objectId);
  };

  const handleObjectClick = (objectId: string) => {
    hookHandleObjectClick(objectId);
    if (selectedTool === "select") {
      // Clicking the selected object again closes the panel
      selectObject(selectedObject === objectId && isPanelOpen ? null : objectId);
    }
  };

  const handleCanvasMouseUp = async (e: React.MouseEvent) => {
    if (
      !isDrawing ||
      !currentScene ||
      (selectedTool !== "rectangle" && selectedTool !== "circle") ||
      isCreatingObject
    )
      return;

    // A click without dragging does not create an object
    if (!hasMoved) {
      finishDrawing();
      return;
    }

    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const success = await createObject(
      startPos,
      { x: e.clientX - rect.left, y: e.clientY - rect.top },
      selectedTool,
    );

    if (success) {
      finishDrawing();
      onToolSelect("select");
    }
  };

  // Delete key removes the selected object (except while typing)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isTyping =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable;

      if (e.key === "Delete" && selectedObject && !isTyping) {
        onObjectDeleteRequest(selectedObject);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedObject, onObjectDeleteRequest]);

  if (!currentScene) {
    return (
      <div className="flex-1 flex items-center justify-center h-full">
        <p className="text-gray-500 dark:text-gray-400">
          Aucune scène sélectionnée
        </p>
      </div>
    );
  }

  const displayError = error || localError;

  return (
    <div className="flex flex-col h-full">
      {displayError && (
        <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 pb-4">
          <div className="text-red-600 dark:text-red-400 text-sm bg-red-50 dark:bg-red-900/20 p-2 rounded">
            {displayError}
          </div>
        </div>
      )}

      <div className="flex flex-1 overflow-hidden">
        <CanvasArea
          currentScene={currentScene}
          canvasRef={canvasRef}
          selectedTool={selectedTool}
          selectedObject={selectedObject}
          isDrawing={isDrawing}
          startPos={startPos}
          currentPos={currentPos}
          hasMoved={hasMoved}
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

        <div
          className={`bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 transition-all flex-shrink-0 overflow-hidden ${
            isPanelOpen ? "w-80" : "w-0"
          }`}
          style={{ zIndex: 10 }}
        >
          {selectedObject && (
            <ObjectPropertiesPanel
              key={selectedObject}
              objectId={selectedObject}
              onDeleteRequest={() => onObjectDeleteRequest(selectedObject)}
              onClose={() => selectObject(null)}
              panelStates={panelStates}
              onPanelToggle={onPanelToggle}
            />
          )}
        </div>
      </div>
    </div>
  );
};
