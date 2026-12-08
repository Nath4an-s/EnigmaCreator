import React from "react";
import { InteractiveObject } from "./InteractiveObject";
import type {
  DraggedObject,
  EditorTool,
  InteractiveObject as InteractiveObjectType,
  ResizeDirection,
  ResizingObject,
  Scene,
} from "../../../types";

interface Point {
  x: number;
  y: number;
}

interface CanvasAreaProps {
  currentScene: Scene;
  canvasRef: React.RefObject<HTMLDivElement>;
  selectedTool: EditorTool;
  selectedObject: string | null;
  isDrawing: boolean;
  startPos: Point;
  currentPos: Point;
  hasMoved: boolean;
  draggedObject: DraggedObject | null;
  isResizing: boolean;
  resizingObject: ResizingObject | null;
  isCreatingObject: boolean;
  onCanvasMouseDown: (e: React.MouseEvent) => void;
  onCanvasMouseMove: (e: React.MouseEvent) => void;
  onCanvasMouseUp: (e: React.MouseEvent) => void;
  onObjectMouseDown: (e: React.MouseEvent, objectId: string) => void;
  onObjectClick: (objectId: string) => void;
  onResizeMouseDown: (
    e: React.MouseEvent,
    objectId: string,
    direction: ResizeDirection,
  ) => void;
}

const isDrawingTool = (tool: EditorTool) =>
  tool === "rectangle" || tool === "circle";

export const CanvasArea: React.FC<CanvasAreaProps> = ({
  currentScene,
  canvasRef,
  selectedTool,
  selectedObject,
  isDrawing,
  startPos,
  currentPos,
  hasMoved,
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
  const cursor =
    selectedTool === "select"
      ? "default"
      : selectedTool === "drag"
        ? "grab"
        : isCreatingObject
          ? "wait"
          : "crosshair";

  /** The object as it should be drawn, including live drag/resize previews. */
  const displayed = (obj: InteractiveObjectType): InteractiveObjectType => {
    if (isResizing && resizingObject?.id === obj.id) {
      return {
        ...obj,
        x: resizingObject.newX,
        y: resizingObject.newY,
        width: resizingObject.newWidth,
        height: resizingObject.newHeight,
      };
    }
    if (draggedObject?.id === obj.id) {
      return { ...obj, x: draggedObject.x, y: draggedObject.y };
    }
    return obj;
  };

  return (
    <div className="flex-1 overflow-auto bg-gray-100 dark:bg-gray-900 p-4 relative">
      <div className="min-w-fit min-h-fit flex justify-center items-start pt-8">
        <div
          ref={canvasRef}
          className="relative bg-gray-300 dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden"
          style={{
            width: currentScene.width,
            height: currentScene.height,
            cursor,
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

          {currentScene.interactiveObjects.map((obj) => (
            <InteractiveObject
              key={obj.id}
              object={displayed(obj)}
              isSelected={selectedObject === obj.id}
              selectedTool={selectedTool}
              isDragged={draggedObject?.id === obj.id}
              isResizing={isResizing && resizingObject?.id === obj.id}
              onMouseDown={onObjectMouseDown}
              onClick={onObjectClick}
              onResizeMouseDown={onResizeMouseDown}
            />
          ))}

          {/* Drawing Preview */}
          {isDrawing && isDrawingTool(selectedTool) && hasMoved && (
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
    </div>
  );
};
