import React from "react";
import { Plus } from "lucide-react";
import { InteractiveObject } from "./InteractiveObject";
import {
  Scene,
  InteractiveObject as InteractiveObjectType,
} from "../../../types";

interface CanvasAreaProps {
  currentScene: Scene;
  canvasRef: React.RefObject<HTMLDivElement>;
  selectedTool: "select" | "rectangle" | "circle" | "drag";
  selectedObject: string | null;
  isDrawing: boolean;
  startPos: { x: number; y: number };
  currentPos: { x: number; y: number };
  hasMoved: boolean;
  isDragging: boolean;
  draggedObject: { id: string; x: number; y: number } | null;
  isResizing: boolean;
  resizingObject: {
    id: string;
    startX: number;
    startY: number;
    startWidth: number;
    startHeight: number;
    newX: number;
    newY: number;
    newWidth: number;
    newHeight: number;
  } | null;
  isCreatingObject: boolean;
  onCanvasMouseDown: (e: React.MouseEvent) => void;
  onCanvasMouseMove: (e: React.MouseEvent) => void;
  onCanvasMouseUp: (e: React.MouseEvent) => void;
  onObjectMouseDown: (e: React.MouseEvent, objectId: string) => void;
  onObjectClick: (objectId: string) => void;
  onResizeMouseDown: (
    e: React.MouseEvent,
    objectId: string,
    direction: "nw" | "ne" | "sw" | "se",
  ) => void;
}

export const CanvasArea: React.FC<CanvasAreaProps> = ({
  currentScene,
  canvasRef,
  selectedTool,
  selectedObject,
  isDrawing,
  startPos,
  currentPos,
  hasMoved,
  isDragging,
  draggedObject,
  isResizing,
  resizingObject,
  isCreatingObject,
  onCanvasMouseDown,
  onCanvasMouseMove,
  onCanvasMouseUp,
  onObjectMouseDown,
  onObjectClick,
  onResizeMouseDown,
}) => {
  const getCanvasCursor = () => {
    if (selectedTool === "select") return "default";
    if (selectedTool === "drag") return "grab";
    if (isCreatingObject) return "wait";
    return "crosshair";
  };

  return (
    <div className="flex-1 overflow-auto bg-gray-100 dark:bg-gray-900 p-4 relative">
      <div
        ref={canvasRef}
        className="relative bg-gray-300 dark:bg-gray-800 rounded-lg shadow-lg mx-auto overflow-hidden"
        style={{
          width: currentScene.width,
          height: currentScene.height,
          cursor: getCanvasCursor(),
        }}
        onMouseDown={onCanvasMouseDown}
        onMouseUp={onCanvasMouseUp}
        onMouseMove={onCanvasMouseMove}
      >
        {currentScene.backgroundImage && (
          <img
            src={currentScene.backgroundImage}
            alt="background"
            className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
            draggable={false}
            style={{ zIndex: 0 }}
          />
        )}

        {/* Render Interactive Objects */}
        {currentScene.interactiveObjects.map((obj: InteractiveObjectType) => {
          const isDragged = draggedObject?.id === obj.id;
          const isCurrentlyResizing =
            isResizing && resizingObject?.id === obj.id;

          // Don't render the object normally if it's being resized (special handling)
          if (isCurrentlyResizing && resizingObject) {
            return (
              <InteractiveObject
                key={obj.id}
                object={{
                  ...obj,
                  x: resizingObject.newX,
                  y: resizingObject.newY,
                  width: resizingObject.newWidth,
                  height: resizingObject.newHeight,
                }}
                isSelected={selectedObject === obj.id}
                selectedTool={selectedTool}
                isDragged={false}
                isResizing={true}
                resizingData={{
                  newX: resizingObject.newX,
                  newY: resizingObject.newY,
                  newWidth: resizingObject.newWidth,
                  newHeight: resizingObject.newHeight,
                }}
                onMouseDown={onObjectMouseDown}
                onClick={onObjectClick}
                onResizeMouseDown={onResizeMouseDown}
              />
            );
          }

          return (
            <InteractiveObject
              key={obj.id}
              object={obj}
              isSelected={selectedObject === obj.id}
              selectedTool={selectedTool}
              isDragged={isDragged}
              draggedPosition={isDragged ? draggedObject : undefined}
              isResizing={false}
              onMouseDown={onObjectMouseDown}
              onClick={onObjectClick}
              onResizeMouseDown={onResizeMouseDown}
            />
          );
        })}

        {/* Drawing Preview */}
        {isDrawing &&
          selectedTool !== "select" &&
          selectedTool !== "drag" &&
          hasMoved && (
            <div
              className="absolute border-2 border-primary-500 bg-primary-100/50"
              style={{
                left: Math.min(startPos.x, currentPos.x),
                top: Math.min(startPos.y, currentPos.y),
                width: Math.abs(currentPos.x - startPos.x),
                height: Math.abs(currentPos.y - startPos.y),
                borderRadius: selectedTool === "circle" ? "50%" : "0",
              }}
            />
          )}

        {/* Empty State */}
        {currentScene.interactiveObjects.length === 0 && !isCreatingObject && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <Plus className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
              <p className="text-gray-400 dark:text-gray-500">
                Utilisez les outils de création dans l'en-tête pour ajouter des
                objets interactifs
              </p>
              <p className="text-sm text-gray-300 dark:text-gray-600 mt-2">
                Sélectionnez Rectangle ou Cercle, puis dessinez sur le canevas
              </p>
            </div>
          </div>
        )}

        {/* Creating Object Loading State */}
        {isCreatingObject && (
          <div className="absolute inset-0 bg-black/10 flex items-center justify-center">
            <div className="bg-white dark:bg-gray-800 p-4 rounded-lg shadow-lg">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-500 mx-auto mb-2"></div>
              <p className="text-sm text-gray-600 dark:text-gray-300">
                Objet en cours de création...
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
