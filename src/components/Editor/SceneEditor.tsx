import React, { useState, useRef, useCallback, useEffect } from "react";
import {
  Plus,
  Square,
  Circle,
  MousePointer,
  Save,
  Eye,
  Trash2,
  Settings,
  Copy,
  Check,
  Move,
  X,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useGameStore } from "../../stores/gameStore";
import { InteractiveObject } from "../../types";
import { SoundManager } from "./SoundManager";
import { useNavigate } from "react-router-dom";

interface SceneEditorProps {
  sceneId: string;
}

export const SceneEditor: React.FC<SceneEditorProps> = ({ sceneId }) => {
  const navigate = useNavigate();
  const {
    currentScene,
    addInteractiveObject,
    updateInteractiveObject,
    deleteInteractiveObject,
    error,
    clearError,
  } = useGameStore();
  const [selectedTool, setSelectedTool] = useState<
    "select" | "rectangle" | "circle" | "drag"
  >("select");
  const [selectedObject, setSelectedObject] = useState<string | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [currentPos, setCurrentPos] = useState({ x: 0, y: 0 });
  const [hasMoved, setHasMoved] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [draggedObject, setDraggedObject] = useState<{
    id: string;
    x: number;
    y: number;
  } | null>(null);
  const [localError, setLocalError] = useState("");
  const [isCreatingObject, setIsCreatingObject] = useState(false);
  const [showObjectIds, setShowObjectIds] = useState(false);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);
  const mouseMoveHandler = useRef<((e: MouseEvent) => void) | null>(null);
  const mouseUpHandler = useRef<(() => void) | null>(null);
  const [isResizing, setIsResizing] = useState(false);
  const [resizeDirection, setResizeDirection] = useState<
    null | "nw" | "ne" | "sw" | "se"
  >(null);
  const [resizingObject, setResizingObject] = useState<null | {
    id: string;
    startX: number;
    startY: number;
    startWidth: number;
    startHeight: number;
    newX: number;
    newY: number;
    newWidth: number;
    newHeight: number;
  }>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "d" && selectedObject && !showDeleteConfirm) {
        setShowDeleteConfirm(true);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedObject, showDeleteConfirm]);

  const handleDeleteObject = async () => {
    if (!selectedObject) return;

    try {
      const success = await deleteInteractiveObject(selectedObject);
      if (success) {
        setSelectedObject(null);
        setIsPanelOpen(false);
        setShowDeleteConfirm(false);
      } else {
        setLocalError("Failed to delete object. Please try again.");
      }
    } catch (err) {
      setLocalError("An error occurred while deleting the object.");
      console.error("Error deleting object:", err);
    }
  };

  const handleCanvasMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (
        !currentScene ||
        selectedTool === "select" ||
        selectedTool === "drag" ||
        isCreatingObject
      )
        return;

      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;

      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      setStartPos({ x, y });
      setIsDrawing(true);
      setHasMoved(false);
    },
    [currentScene, selectedTool, isCreatingObject],
  );

  const handleCanvasMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (
        !isDrawing ||
        !currentScene ||
        selectedTool === "select" ||
        selectedTool === "drag" ||
        isCreatingObject
      )
        return;

      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;

      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      setCurrentPos({ x, y });
      if (!hasMoved) {
        setHasMoved(true);
      }
    },
    [isDrawing, currentScene, selectedTool, isCreatingObject, hasMoved],
  );

  const handleCanvasMouseUp = useCallback(
    async (e: React.MouseEvent) => {
      if (
        !isDrawing ||
        !currentScene ||
        selectedTool === "select" ||
        selectedTool === "drag" ||
        isCreatingObject
      )
        return;

      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;

      const endX = e.clientX - rect.left;
      const endY = e.clientY - rect.top;

      const width = Math.abs(endX - startPos.x);
      const height = Math.abs(endY - startPos.y);

      if (width > 10 && height > 10) {
        setLocalError("");
        clearError();
        setIsCreatingObject(true);

        const newObject: Omit<InteractiveObject, "id" | "sceneId"> = {
          type: "clickable",
          x: Math.round(Math.min(startPos.x, endX)),
          y: Math.round(Math.min(startPos.y, endY)),
          width: Math.round(width),
          height: Math.round(height),
          shape: selectedTool as "rectangle" | "circle",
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
          }
        } catch (err) {
          setLocalError("Network error. Please check your connection.");
        } finally {
          setIsCreatingObject(false);
        }
      }

      setIsDrawing(false);
      setSelectedTool("select");
    },
    [
      isDrawing,
      currentScene,
      selectedTool,
      startPos,
      sceneId,
      addInteractiveObject,
      clearError,
      isCreatingObject,
    ],
  );

  const handleObjectMouseDown = (e: React.MouseEvent, objectId: string) => {
    if (selectedTool !== "drag") return;

    const obj = currentScene?.interactiveObjects.find((o) => o.id === objectId);
    if (!obj) return;

    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    setDragOffset({
      x: mouseX - obj.x,
      y: mouseY - obj.y,
    });

    setDraggedObject({
      id: objectId,
      x: obj.x,
      y: obj.y,
    });

    setIsDragging(true);
    setSelectedObject(objectId);
    e.stopPropagation();
  };

  const handleObjectMouseMove = useCallback(
    (e: MouseEvent) => {
      if (
        !isDragging ||
        !selectedObject ||
        !currentScene ||
        !draggedObject ||
        !canvasRef.current
      )
        return;

      const rect = canvasRef.current.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const newX = Math.max(
        0,
        Math.min(mouseX - dragOffset.x, currentScene.width - 100),
      );
      const newY = Math.max(
        0,
        Math.min(mouseY - dragOffset.y, currentScene.height - 100),
      );

      setDraggedObject((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          x: Math.round(newX),
          y: Math.round(newY),
        };
      });
    },
    [isDragging, selectedObject, currentScene, draggedObject, dragOffset],
  );

  const handleObjectMouseUp = useCallback(async () => {
    if (!draggedObject) return;

    try {
      const success = await updateInteractiveObject(draggedObject.id, {
        x: draggedObject.x,
        y: draggedObject.y,
      });
      if (!success) {
        setLocalError("Failed to update object position. Please try again.");
      }
    } catch (err) {
      setLocalError("Network error. Please check your connection.");
    }

    setIsDragging(false);
    setDraggedObject(null);
  }, [draggedObject, updateInteractiveObject]);

  useEffect(() => {
    if (isDragging) {
      mouseMoveHandler.current = handleObjectMouseMove;
      mouseUpHandler.current = handleObjectMouseUp;

      window.addEventListener("mousemove", mouseMoveHandler.current);
      window.addEventListener("mouseup", mouseUpHandler.current);
    }

    return () => {
      if (mouseMoveHandler.current) {
        window.removeEventListener("mousemove", mouseMoveHandler.current);
      }
      if (mouseUpHandler.current) {
        window.removeEventListener("mouseup", mouseUpHandler.current);
      }
    };
  }, [isDragging, handleObjectMouseMove, handleObjectMouseUp]);

  const handleObjectClick = (objectId: string) => {
    if (selectedTool === "select") {
      if (selectedObject === objectId && isPanelOpen) {
        setIsPanelOpen(false);
        setSelectedObject(null);
      } else {
        setSelectedObject(objectId);
        setIsPanelOpen(true);
      }
    }
  };

  const closePanel = () => {
    setIsPanelOpen(false);
    setSelectedObject(null);
  };

  const handlePreview = () => {
    if (currentScene) {
      navigate(`/play/${currentScene.gameId}`, {
        state: {
          from: "editor",
          startSceneId: currentScene.id,
        },
      });
    }
  };

  const handleResizeMouseDown = (
    e: React.MouseEvent,
    objectId: string,
    direction: "nw" | "ne" | "sw" | "se",
  ) => {
    if (selectedTool !== "select") return;
    e.stopPropagation();
    const obj = currentScene?.interactiveObjects.find((o) => o.id === objectId);
    if (!obj || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    setIsResizing(true);
    setResizeDirection(direction);
    setResizingObject({
      id: objectId,
      startX: obj.x,
      startY: obj.y,
      startWidth: obj.width,
      startHeight: obj.height,
      newX: obj.x,
      newY: obj.y,
      newWidth: obj.width,
      newHeight: obj.height,
    });
  };

  const handleResizeMouseMove = useCallback(
    (e: MouseEvent) => {
      if (
        !isResizing ||
        !resizeDirection ||
        !resizingObject ||
        !currentScene ||
        !canvasRef.current
      )
        return;
      const rect = canvasRef.current.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;
      let newX = resizingObject.startX;
      let newY = resizingObject.startY;
      let newWidth = resizingObject.startWidth;
      let newHeight = resizingObject.startHeight;
      switch (resizeDirection) {
        case "nw":
          newWidth =
            resizingObject.startWidth + (resizingObject.startX - mouseX);
          newHeight =
            resizingObject.startHeight + (resizingObject.startY - mouseY);
          newX = mouseX;
          newY = mouseY;
          break;
        case "ne":
          newWidth = mouseX - resizingObject.startX;
          newHeight =
            resizingObject.startHeight + (resizingObject.startY - mouseY);
          newY = mouseY;
          break;
        case "sw":
          newWidth =
            resizingObject.startWidth + (resizingObject.startX - mouseX);
          newX = mouseX;
          newHeight = mouseY - resizingObject.startY;
          break;
        case "se":
          newWidth = mouseX - resizingObject.startX;
          newHeight = mouseY - resizingObject.startY;
          break;
      }
      // Limites minimales
      newWidth = Math.max(20, newWidth);
      newHeight = Math.max(20, newHeight);
      setResizingObject((prev) =>
        prev ? { ...prev, newX, newY, newWidth, newHeight } : null,
      );
    },
    [isResizing, resizeDirection, resizingObject, currentScene],
  );

  const handleResizeMouseUp = useCallback(async () => {
    if (!isResizing || !resizeDirection || !resizingObject) return;
    try {
      const success = await updateInteractiveObject(resizingObject.id, {
        x:
          resizingObject.newX !== undefined
            ? Math.round(resizingObject.newX)
            : resizingObject.startX,
        y:
          resizingObject.newY !== undefined
            ? Math.round(resizingObject.newY)
            : resizingObject.startY,
        width:
          resizingObject.newWidth !== undefined
            ? Math.round(resizingObject.newWidth)
            : resizingObject.startWidth,
        height:
          resizingObject.newHeight !== undefined
            ? Math.round(resizingObject.newHeight)
            : resizingObject.startHeight,
      });
      if (!success) {
        setLocalError("Failed to resize object. Please try again.");
      }
    } catch (err) {
      setLocalError("Network error. Please check your connection.");
    }
    setIsResizing(false);
    setResizeDirection(null);
    setResizingObject(null);
  }, [isResizing, resizeDirection, resizingObject, updateInteractiveObject]);

  useEffect(() => {
    if (isResizing) {
      window.addEventListener("mousemove", handleResizeMouseMove);
      window.addEventListener("mouseup", handleResizeMouseUp);
    }
    return () => {
      if (isResizing) {
        window.removeEventListener("mousemove", handleResizeMouseMove);
        window.removeEventListener("mouseup", handleResizeMouseUp);
      }
    };
  }, [isResizing, handleResizeMouseMove, handleResizeMouseUp]);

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
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              {currentScene.name}
            </h2>
            {isCreatingObject && (
              <span className="text-sm text-primary-600 dark:text-primary-400">
                Creating object...
              </span>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <div className="flex items-center space-x-1 bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
              <button
                onClick={() => setSelectedTool("select")}
                disabled={isCreatingObject}
                className={`p-2 rounded transition-colors disabled:opacity-50 ${
                  selectedTool === "select"
                    ? "bg-primary-600 text-white"
                    : "text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                }`}
                title="Select"
              >
                <MousePointer className="h-4 w-4" />
              </button>
              <button
                onClick={() => setSelectedTool("drag")}
                disabled={isCreatingObject}
                className={`p-2 rounded transition-colors disabled:opacity-50 ${
                  selectedTool === "drag"
                    ? "bg-primary-600 text-white"
                    : "text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                }`}
                title="Drag and Drop"
              >
                <Move className="h-4 w-4" />
              </button>
              <button
                onClick={() => setSelectedTool("rectangle")}
                disabled={isCreatingObject}
                className={`p-2 rounded transition-colors disabled:opacity-50 ${
                  selectedTool === "rectangle"
                    ? "bg-primary-600 text-white"
                    : "text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                }`}
                title="Rectangle"
              >
                <Square className="h-4 w-4" />
              </button>
              <button
                onClick={() => setSelectedTool("circle")}
                disabled={isCreatingObject}
                className={`p-2 rounded transition-colors disabled:opacity-50 ${
                  selectedTool === "circle"
                    ? "bg-primary-600 text-white"
                    : "text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                }`}
                title="Circle"
              >
                <Circle className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center space-x-2">
              <button
                disabled={isCreatingObject}
                className="px-3 py-1.5 text-sm bg-secondary-600 text-white rounded-lg hover:bg-secondary-700 transition-colors disabled:opacity-50"
              >
                <Save className="h-4 w-4 inline mr-1" />
                Save
              </button>
              <button
                disabled={isCreatingObject}
                className="px-3 py-1.5 text-sm bg-accent-600 text-white rounded-lg hover:bg-accent-700 transition-colors disabled:opacity-50"
                onClick={handlePreview}
              >
                <Eye className="h-4 w-4 inline mr-1" />
                Preview
              </button>
            </div>
          </div>
        </div>

        {displayError && (
          <div className="mt-3 text-red-600 dark:text-red-400 text-sm bg-red-50 dark:bg-red-900/20 p-2 rounded">
            {displayError}
          </div>
        )}
      </div>

      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 overflow-auto bg-gray-100 dark:bg-gray-900 p-4 relative">
          <div
            ref={canvasRef}
            className="relative bg-white dark:bg-gray-800 rounded-lg shadow-lg mx-auto"
            style={{
              width: currentScene.width,
              height: currentScene.height,
              backgroundImage: currentScene.backgroundImage
                ? `url(${currentScene.backgroundImage})`
                : undefined,
              backgroundSize: "cover",
              backgroundPosition: "center",
              cursor:
                selectedTool === "select"
                  ? "default"
                  : selectedTool === "drag"
                    ? "grab"
                    : isCreatingObject
                      ? "wait"
                      : "crosshair",
            }}
            onMouseDown={handleCanvasMouseDown}
            onMouseUp={handleCanvasMouseUp}
            onMouseMove={handleCanvasMouseMove}
          >
            {currentScene.interactiveObjects.map((obj) => {
              const isDragged = draggedObject?.id === obj.id;
              const displayX = isDragged ? draggedObject.x : obj.x;
              const displayY = isDragged ? draggedObject.y : obj.y;

              if (
                isResizing &&
                resizingObject &&
                resizingObject.id === obj.id
              ) {
                return (
                  <div
                    key={obj.id}
                    className={`absolute border-2 transition-all ${
                      selectedObject === obj.id
                        ? "border-primary-500 bg-primary-100/50"
                        : "border-primary-300 bg-primary-50/30 hover:border-primary-400"
                    } ${
                      obj.shape === "circle" ? "rounded-full" : "rounded"
                    } ${selectedTool === "select" ? "cursor-default" : selectedTool === "drag" ? "cursor-move" : "pointer-events-none"}`}
                    style={{
                      left:
                        resizingObject.newX !== undefined
                          ? resizingObject.newX
                          : resizingObject.startX,
                      top:
                        resizingObject.newY !== undefined
                          ? resizingObject.newY
                          : resizingObject.startY,
                      width:
                        resizingObject.newWidth !== undefined
                          ? resizingObject.newWidth
                          : resizingObject.startWidth,
                      height:
                        resizingObject.newHeight !== undefined
                          ? resizingObject.newHeight
                          : resizingObject.startHeight,
                      transform: obj.properties?.spriteScale
                        ? `scale(${obj.properties.spriteScale})`
                        : undefined,
                      transition: "none",
                      backgroundImage: obj.properties?.sprite
                        ? `url(${obj.properties.sprite})`
                        : undefined,
                      backgroundSize: "contain",
                      backgroundPosition: "center",
                      backgroundRepeat: "no-repeat",
                      zIndex: 30,
                    }}
                    onMouseDown={(e) => handleObjectMouseDown(e, obj.id)}
                    onClick={() => handleObjectClick(obj.id)}
                  >
                    <div className="absolute -top-6 left-0 text-xs bg-primary-600 text-white px-2 py-1 rounded text-nowrap">
                      {obj.properties.name}
                    </div>
                    <div className="absolute -bottom-6 left-0 text-xs bg-gray-600 text-white px-2 py-1 rounded text-nowrap">
                      {obj.properties.actionType}
                    </div>
                    {/* Handles de resize sur les 4 coins */}
                    {/* Nord-Ouest */}
                    <div
                      className="absolute w-3 h-3 bg-primary-500 border-2 border-white rounded-full cursor-nwse-resize z-10"
                      style={{ left: -6, top: -6 }}
                      onMouseDown={(e) =>
                        handleResizeMouseDown(e, obj.id, "nw")
                      }
                    />
                    {/* Nord-Est */}
                    <div
                      className="absolute w-3 h-3 bg-primary-500 border-2 border-white rounded-full cursor-nesw-resize z-10"
                      style={{ right: -6, top: -6 }}
                      onMouseDown={(e) =>
                        handleResizeMouseDown(e, obj.id, "ne")
                      }
                    />
                    {/* Sud-Ouest */}
                    <div
                      className="absolute w-3 h-3 bg-primary-500 border-2 border-white rounded-full cursor-nesw-resize z-10"
                      style={{ left: -6, bottom: -6 }}
                      onMouseDown={(e) =>
                        handleResizeMouseDown(e, obj.id, "sw")
                      }
                    />
                    {/* Sud-Est */}
                    <div
                      className="absolute w-3 h-3 bg-primary-500 border-2 border-white rounded-full cursor-nwse-resize z-10"
                      style={{ right: -6, bottom: -6 }}
                      onMouseDown={(e) =>
                        handleResizeMouseDown(e, obj.id, "se")
                      }
                    />
                  </div>
                );
              } else {
                return (
                  <div
                    key={obj.id}
                    className={`absolute border-2 transition-all ${
                      selectedObject === obj.id
                        ? "border-primary-500 bg-primary-100/50"
                        : "border-primary-300 bg-primary-50/30 hover:border-primary-400"
                    } ${
                      obj.shape === "circle" ? "rounded-full" : "rounded"
                    } ${selectedTool === "select" ? "cursor-default" : selectedTool === "drag" ? "cursor-move" : "pointer-events-none"}`}
                    style={{
                      left: displayX,
                      top: displayY,
                      width: obj.width,
                      height: obj.height,
                      transform: isDragging
                        ? "none"
                        : obj.properties?.spriteScale
                          ? `scale(${obj.properties.spriteScale})`
                          : undefined,
                      transition: isDragging ? "none" : undefined,
                      backgroundImage: obj.properties?.sprite
                        ? `url(${obj.properties.sprite})`
                        : undefined,
                      backgroundSize: "contain",
                      backgroundPosition: "center",
                      backgroundRepeat: "no-repeat",
                      display:
                        isResizing &&
                        resizingObject &&
                        resizingObject.id === obj.id
                          ? "none"
                          : undefined,
                    }}
                    onMouseDown={(e) => handleObjectMouseDown(e, obj.id)}
                    onClick={() => handleObjectClick(obj.id)}
                  >
                    <div className="absolute -top-6 left-0 text-xs bg-primary-600 text-white px-2 py-1 rounded text-nowrap">
                      {obj.properties.name}
                    </div>
                    <div className="absolute -bottom-6 left-0 text-xs bg-gray-600 text-white px-2 py-1 rounded text-nowrap">
                      {obj.properties.actionType}
                    </div>
                    {selectedObject === obj.id &&
                      selectedTool === "select" &&
                      !isResizing && (
                        <>
                          {/* Handles de resize sur les 4 coins */}
                          {/* Nord-Ouest */}
                          <div
                            className="absolute w-3 h-3 bg-primary-500 border-2 border-white rounded-full cursor-nwse-resize z-10"
                            style={{ left: -6, top: -6 }}
                            onMouseDown={(e) =>
                              handleResizeMouseDown(e, obj.id, "nw")
                            }
                          />
                          {/* Nord-Est */}
                          <div
                            className="absolute w-3 h-3 bg-primary-500 border-2 border-white rounded-full cursor-nesw-resize z-10"
                            style={{ right: -6, top: -6 }}
                            onMouseDown={(e) =>
                              handleResizeMouseDown(e, obj.id, "ne")
                            }
                          />
                          {/* Sud-Ouest */}
                          <div
                            className="absolute w-3 h-3 bg-primary-500 border-2 border-white rounded-full cursor-nesw-resize z-10"
                            style={{ left: -6, bottom: -6 }}
                            onMouseDown={(e) =>
                              handleResizeMouseDown(e, obj.id, "sw")
                            }
                          />
                          {/* Sud-Est */}
                          <div
                            className="absolute w-3 h-3 bg-primary-500 border-2 border-white rounded-full cursor-nwse-resize z-10"
                            style={{ right: -6, bottom: -6 }}
                            onMouseDown={(e) =>
                              handleResizeMouseDown(e, obj.id, "se")
                            }
                          />
                        </>
                      )}
                  </div>
                );
              }
            })}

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

            {currentScene?.interactiveObjects.length === 0 &&
              !isCreatingObject && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center">
                    <Plus className="h-12 w-12 text-gray-300 dark:text-gray-600 mx-auto mb-4" />
                    <p className="text-gray-400 dark:text-gray-500">
                      Sélectionnez un outil et cliquez pour ajouter des objets
                      interactifs
                    </p>
                  </div>
                </div>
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

        <div
          className={`bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 transition-all flex-shrink-0 overflow-hidden ${isPanelOpen ? "w-80" : "w-0"}`}
          style={{ zIndex: 10 }}
        >
          {selectedObject && (
            <ObjectPropertiesPanel
              objectId={selectedObject}
              onDelete={async () => {
                clearError();
                const success = await deleteInteractiveObject(selectedObject);
                if (success) {
                  setSelectedObject(null);
                  setIsPanelOpen(false);
                } else {
                  setLocalError("Failed to delete object. Please try again.");
                }
              }}
              onClose={closePanel}
            />
          )}
        </div>
      </div>

      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-sm w-full mx-4">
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

interface ObjectPropertiesPanelProps {
  objectId: string;
  onDelete: () => Promise<void>;
  onClose: () => void;
}

const ObjectPropertiesPanel: React.FC<ObjectPropertiesPanelProps> = ({
  objectId,
  onDelete,
  onClose,
}) => {
  const { currentScene, currentGame, updateInteractiveObject, clearError } =
    useGameStore();
  const [localError, setLocalError] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showSound, setShowSound] = useState(false);
  const [showSprite, setShowSprite] = useState(false);
  const [showConditional, setShowConditional] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [localProperties, setLocalProperties] = useState<any>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const obj = currentScene?.interactiveObjects.find((o) => o.id === objectId);

  useEffect(() => {
    if (obj) {
      setLocalProperties(obj.properties);
    }
  }, [obj]);

  if (!obj) return null;

  const handlePropertyChange = (property: string, value: any) => {
    setLocalProperties((prev: any) => ({
      ...prev,
      [property]: value,
    }));
  };

  // FIXED: Immediate save function for sound properties
  const handleSoundPropertyChange = async (property: string, value: any) => {
    console.log("🎵 Updating sound property:", { property, value });
    setLocalProperties((prev: any) => ({
      ...prev,
      [property]: value,
    }));

    setLocalError("");
    clearError();

    const success = await updateInteractiveObject(objectId, {
      properties: {
        ...localProperties,
        [property]: value,
      },
    });

    if (!success) {
      setLocalError("Failed to update sound property. Please try again.");
      // Revert local state on failure
      setLocalProperties((prev: any) => ({
        ...prev,
        [property]: (obj.properties as any)[property] || "",
      }));
    } else {
      console.log("✅ Sound property saved successfully");
    }
  };

  const handleBlur = async () => {
    if (!localProperties) return;

    setLocalError("");
    clearError();

    const success = await updateInteractiveObject(objectId, {
      properties: localProperties,
    });

    if (!success) {
      setLocalError("Failed to update object properties. Please try again.");
    }
  };

  const copyToClipboard = async (text: string, type: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(type);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.error("Failed to copy to clipboard:", err);
    }
  };

  const handleDeleteClick = () => {
    setShowDeleteConfirm(true);
  };

  const handleConfirmDelete = async () => {
    await onDelete();
    setShowDeleteConfirm(false);
  };

  return (
    <div className="h-full flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Propriétés de l'objet
          </h3>
          <div className="flex items-center space-x-2">
            <button
              onClick={handleDeleteClick}
              className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
              title="Delete object"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              onClick={onClose}
              className="p-2 text-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="bg-purple-50 dark:bg-purple-900/20 p-3 rounded-lg">
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium text-purple-700 dark:text-purple-300">
              ID de l'objet
            </label>
            <button
              onClick={() => copyToClipboard(obj.id, "full")}
              className="flex items-center space-x-1 px-2 py-1 text-xs bg-purple-600 text-white rounded hover:bg-purple-700 transition-colors"
            >
              {copiedId === "full" ? (
                <Check className="h-3 w-3" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
              <span>{copiedId === "full" ? "Copied!" : "Copy"}</span>
            </button>
          </div>
          <div className="font-mono text-sm text-purple-800 dark:text-purple-200 bg-white dark:bg-gray-800 p-2 rounded border break-all">
            {obj.id}
          </div>
          <p className="text-xs text-purple-600 dark:text-purple-400 mt-1">
            Utilisez cet ID pour référencer cet objet dans les conditions ou les
            actions
          </p>
        </div>

        {currentScene?.interactiveObjects &&
          currentScene.interactiveObjects.length > 1 && (
            <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
              <h4 className="text-sm font-medium text-blue-700 dark:text-blue-300 mb-2">
                Objets disponibles dans cette scène
              </h4>
              <div className="space-y-1 max-h-32 overflow-y-auto">
                {currentScene?.interactiveObjects
                  .filter((o) => o.id !== obj.id)
                  .map((otherObj) => (
                    <div
                      key={otherObj.id}
                      className="flex items-center justify-between text-xs bg-white dark:bg-gray-800 p-2 rounded"
                    >
                      <span className="text-gray-700 dark:text-gray-300 truncate">
                        {otherObj.properties.name}
                      </span>
                      <button
                        onClick={() =>
                          copyToClipboard(otherObj.id, otherObj.id)
                        }
                        className="flex items-center space-x-1 px-1 py-0.5 text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-800/30 rounded transition-colors"
                      >
                        {copiedId === otherObj.id ? (
                          <Check className="h-3 w-3" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          )}

        {localError && (
          <div className="text-red-600 dark:text-red-400 text-sm bg-red-50 dark:bg-red-900/20 p-2 rounded">
            {localError}
          </div>
        )}

        <div className="space-y-4">
          {/* Basic Settings */}
          <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg">
            <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3 flex items-center">
              ⚙️ Options de base
            </h4>

            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Nom de l'objet
                </label>
                <input
                  type="text"
                  value={localProperties?.name || ""}
                  onChange={(e) => handlePropertyChange("name", e.target.value)}
                  onBlur={handleBlur}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Type d'action
                </label>
                <select
                  value={localProperties?.actionType || "message"}
                  onChange={(e) =>
                    handlePropertyChange("actionType", e.target.value)
                  }
                  onBlur={handleBlur}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                >
                  <option value="message">Afficher un message</option>
                  <option value="collect">Collecter un objet</option>
                  <option value="scene_change">Changer de scène</option>
                  <option value="dialog">Afficher un dialogue</option>
                  <option value="password">Tester un mot-de-passe</option>
                  <option value="use_item">Utiliser un objet</option>
                  <option value="sequence">Séquence d'objets</option>
                  <option value="switch">Switch</option>
                </select>
              </div>

              {/* New checkbox for deleteWhenComplete */}
              <div className="flex items-center mt-2">
                <input
                  type="checkbox"
                  id="deleteWhenComplete"
                  checked={localProperties?.deleteWhenComplete || false}
                  onChange={(e) =>
                    handlePropertyChange("deleteWhenComplete", e.target.checked)
                  }
                  onBlur={handleBlur}
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                />
                <label
                  htmlFor="deleteWhenComplete"
                  className="ml-2 block text-sm text-gray-700 dark:text-gray-300"
                >
                  Supprimer l'objet lorsque l'action est complétée
                  {localProperties?.actionType === "password" && (
                    <span className="ml-1 text-xs text-primary-600 dark:text-primary-400">
                      (Recommandé pour les actions de mot de passe)
                    </span>
                  )}
                </label>
              </div>
            </div>
          </div>

          {(localProperties?.actionType === "message" ||
            localProperties?.actionType === "dialog") && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                {localProperties?.actionType === "message"
                  ? "Message"
                  : "Dialog Text"}
              </label>
              <textarea
                value={localProperties?.dialogText || ""}
                onChange={(e) =>
                  handlePropertyChange("dialogText", e.target.value)
                }
                onBlur={handleBlur}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                rows={3}
              />
            </div>
          )}

          {localProperties?.actionType === "password" && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Mot-de-Passe
                </label>
                <input
                  type="text"
                  value={localProperties?.password || ""}
                  onChange={(e) =>
                    handlePropertyChange("password", e.target.value)
                  }
                  onBlur={handleBlur}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Password required"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Invitation à saisir
                </label>
                <input
                  type="text"
                  value={localProperties?.passwordPrompt || ""}
                  onChange={(e) =>
                    handlePropertyChange("passwordPrompt", e.target.value)
                  }
                  onBlur={handleBlur}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Enter the password:"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Message de Succès
                </label>
                <input
                  type="text"
                  value={localProperties?.successMessage || ""}
                  onChange={(e) =>
                    handlePropertyChange("successMessage", e.target.value)
                  }
                  onBlur={handleBlur}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Correct password!"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Message d'échec
                </label>
                <input
                  type="text"
                  value={localProperties?.failureMessage || ""}
                  onChange={(e) =>
                    handlePropertyChange("failureMessage", e.target.value)
                  }
                  onBlur={handleBlur}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Incorrect password."
                />
              </div>
            </>
          )}

          {localProperties?.actionType === "use_item" && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Objet requis (ID)
                </label>
                <input
                  type="text"
                  value={localProperties?.requiredItem || ""}
                  onChange={(e) =>
                    handlePropertyChange("requiredItem", e.target.value)
                  }
                  onBlur={handleBlur}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="ID of the required item"
                />
              </div>
              <div className="flex items-center">
                <input
                  type="checkbox"
                  checked={localProperties?.consumeItem || false}
                  onChange={(e) =>
                    handlePropertyChange("consumeItem", e.target.checked)
                  }
                  onBlur={handleBlur}
                  className="mr-2"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  Consumer l'objet utilisé
                </span>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Message d'utilisation de l'objet
                </label>
                <input
                  type="text"
                  value={localProperties?.useItemMessage || ""}
                  onChange={(e) =>
                    handlePropertyChange("useItemMessage", e.target.value)
                  }
                  onBlur={handleBlur}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Item used successfully!"
                />
              </div>
            </>
          )}

          {localProperties?.actionType === "sequence" && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  ID de la Séquence
                </label>
                <input
                  type="text"
                  value={localProperties?.sequenceId || ""}
                  onChange={(e) =>
                    handlePropertyChange("sequenceId", e.target.value)
                  }
                  onBlur={handleBlur}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="sequence1"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Position de la Séquence dans la Séquence
                </label>
                <input
                  type="number"
                  min="1"
                  value={localProperties?.sequencePosition || 1}
                  onChange={(e) =>
                    handlePropertyChange(
                      "sequencePosition",
                      parseInt(e.target.value),
                    )
                  }
                  onBlur={handleBlur}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
              <div className="flex items-center">
                <input
                  type="checkbox"
                  checked={localProperties?.sequenceResetOnError || false}
                  onChange={(e) =>
                    handlePropertyChange(
                      "sequenceResetOnError",
                      e.target.checked,
                    )
                  }
                  onBlur={handleBlur}
                  className="mr-2"
                />
                <span className="text-sm text-gray-700 dark:text-gray-300">
                  Réinitialiser la Séquence en cas d'erreur
                </span>
              </div>
            </>
          )}

          {localProperties?.actionType === "collect" && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  ID de l'objet (optionnel)
                </label>
                <input
                  type="text"
                  value={localProperties?.collectibleId || ""}
                  onChange={(e) =>
                    handlePropertyChange("collectibleId", e.target.value)
                  }
                  onBlur={handleBlur}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Leave blank to use the object name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Description de l'objet
                </label>
                <textarea
                  value={localProperties?.description || ""}
                  onChange={(e) =>
                    handlePropertyChange("description", e.target.value)
                  }
                  onBlur={handleBlur}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  rows={2}
                  placeholder="Describe the object..."
                />
              </div>
              <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  💡 Astuce: Pour personnaliser l'apparence de l'objet dans
                  l'inventaire, utilisez la section "Sprite Settings"
                  ci-dessous. L'image du sprite sera automatiquement utilisée
                  comme icône dans l'inventaire.
                </p>
              </div>
            </>
          )}

          {localProperties?.actionType === "scene_change" && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Scène cible
              </label>
              <select
                value={localProperties?.targetSceneId || ""}
                onChange={(e) =>
                  handlePropertyChange("targetSceneId", e.target.value)
                }
                onBlur={handleBlur}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                <option value="">Selectionnez une scène...</option>
                {currentGame?.scenes.map((scene) => (
                  <option key={scene.id} value={scene.id}>
                    {scene.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Sprite Settings Section */}
          <div className="border border-gray-200 dark:border-gray-700 rounded-lg">
            <button
              onClick={() => setShowSprite(!showSprite)}
              className="w-full flex items-center justify-between p-3 text-left hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              <div className="flex items-center space-x-2">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  🎨 Paramètres du Sprite
                </span>
              </div>
              {showSprite ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>

            {showSprite && (
              <div className="p-3 border-t border-gray-200 dark:border-gray-700 space-y-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    URL du Sprite
                  </label>
                  <input
                    type="text"
                    value={localProperties?.sprite || ""}
                    onChange={(e) =>
                      handlePropertyChange("sprite", e.target.value)
                    }
                    onBlur={handleBlur}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder="https://example.com/sprite.png"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Sprite Scale
                  </label>
                  <input
                    type="number"
                    value={localProperties?.spriteScale || 1}
                    onChange={(e) =>
                      handlePropertyChange(
                        "spriteScale",
                        parseFloat(e.target.value),
                      )
                    }
                    onBlur={handleBlur}
                    step="0.1"
                    min="0.1"
                    max="10"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  />
                </div>

                {localProperties?.sprite && (
                  <div className="mt-2">
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                      Preview:
                    </p>
                    <div className="relative bg-gray-100 dark:bg-gray-700 rounded-lg p-2 w-32 h-32 mx-auto">
                      <img
                        src={localProperties.sprite}
                        alt="Sprite preview"
                        className="w-full h-full object-contain"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.src =
                            "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJjdXJyZW50Q29sb3IiIHN0cm9rZS13aWR0aD0iMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBjbGFzcz0ibHVjaWRlIGx1Y2lkZS1pbWFnZS1vZmYiPjxsaW5lIHgxPSIyIiB5MT0iMiIgeDI9IjIyIiB5Mj0iMjIiLz48cGF0aCBkPSJNMTAuNSAxMC41IDQgNSIvPjxwYXRoIGQ9Im0xNCAxNCA1IDUiLz48cGF0aCBkPSJNMTYuNSA3LjVDMTggOSAyMSAxMi41IDIxIDEyLjVjMCAwLTEuODggMi0zLjUgMy41Ii8+PHBhdGggZD0iTTIgMTIuNUMyIDEyLjUgNS41IDcgOS41IDVNNSAyMWgxNC4zNGE0IDQgMCAwIDAgMS42Ni03LjI1TTMgM2gxOCIvPjwvc3ZnPg==";
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Sound Settings Section */}
          <div className="border border-gray-200 dark:border-gray-700 rounded-lg">
            <button
              onClick={() => setShowSound(!showSound)}
              className="w-full flex items-center justify-between p-3 text-left hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              <div className="flex items-center space-x-2">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  🔊 Réglages sonores
                </span>
              </div>
              {showSound ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>

            {showSound && (
              <div className="p-3 border-t border-gray-200 dark:border-gray-700">
                <p className="text-xs text-gray-600 dark:text-gray-400 mb-3">
                  Ajouter un retour audio pour différentes actions
                </p>

                <div className="space-y-4">
                  {/* Click Sound */}
                  <div>
                    <SoundManager
                      title="Click Sound"
                      selectedSound={localProperties?.clickSound || ""}
                      onSoundSelect={(url) =>
                        handleSoundPropertyChange("clickSound", url)
                      }
                    />
                  </div>

                  {/* Success Sound - for password, sequence, use_item, switch */}
                  {["password", "sequence", "use_item", "switch"].includes(
                    localProperties?.actionType,
                  ) && (
                    <div>
                      <SoundManager
                        title="Success Sound"
                        selectedSound={localProperties?.successSound || ""}
                        onSoundSelect={(url) =>
                          handleSoundPropertyChange("successSound", url)
                        }
                      />
                    </div>
                  )}

                  {/* Error Sound - for password, sequence, use_item */}
                  {["password", "sequence", "use_item"].includes(
                    localProperties?.actionType,
                  ) && (
                    <div>
                      <SoundManager
                        title="Error Sound"
                        selectedSound={localProperties?.errorSound || ""}
                        onSoundSelect={(url) =>
                          handleSoundPropertyChange("errorSound", url)
                        }
                      />
                    </div>
                  )}

                  {/* Collect Sound - for collect action */}
                  {localProperties?.actionType === "collect" && (
                    <div>
                      <SoundManager
                        title="Collect Sound"
                        selectedSound={localProperties?.collectSound || ""}
                        onSoundSelect={(url) =>
                          handleSoundPropertyChange("collectSound", url)
                        }
                      />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Conditional Settings Section */}
          <div className="border border-gray-200 dark:border-gray-700 rounded-lg">
            <button
              onClick={() => setShowConditional(!showConditional)}
              className="w-full flex items-center justify-between p-3 text-left hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              <div className="flex items-center space-x-2">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  🔒 Paramètres Conditionnels
                </span>
              </div>
              {showConditional ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>

            {showConditional && (
              <div className="p-3 border-t border-gray-200 dark:border-gray-700">
                <p className="text-xs text-gray-600 dark:text-gray-400 mb-3">
                  Définissez les conditions pour que cette action soit
                  disponible
                </p>

                <div className="space-y-3">
                  <div className="flex items-center">
                    <label className="flex items-center">
                      <input
                        type="checkbox"
                        checked={localProperties?.isHidden || false}
                        onChange={(e) =>
                          handlePropertyChange("isHidden", e.target.checked)
                        }
                        onBlur={handleBlur}
                        className="mr-2"
                      />
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        Caché par défaut
                      </span>
                    </label>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Objets requis dans l'inventaire (ID séparés par des
                      virgules)
                    </label>
                    <input
                      type="text"
                      value={
                        localProperties?.enableConditions?.requiredItems?.join(
                          ", ",
                        ) || ""
                      }
                      onChange={(e) =>
                        handlePropertyChange("enableConditions", {
                          ...localProperties?.enableConditions,
                          requiredItems: e.target.value
                            .split(",")
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      onBlur={handleBlur}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="item1, item2, item3"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Objets qui doivent avoir été cliqués (ID séparés par des
                      virgules)
                    </label>
                    <input
                      type="text"
                      value={
                        localProperties?.enableConditions?.requiredClicks?.join(
                          ", ",
                        ) || ""
                      }
                      onChange={(e) =>
                        handlePropertyChange("enableConditions", {
                          ...localProperties?.enableConditions,
                          requiredClicks: e.target.value
                            .split(",")
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      onBlur={handleBlur}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="obj1, obj2, obj3"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Interrupteurs qui doivent être activés (ID séparés par des
                      virgules)
                    </label>
                    <input
                      type="text"
                      value={
                        localProperties?.enableConditions?.requiredSwitches?.join(
                          ", ",
                        ) || ""
                      }
                      onChange={(e) =>
                        handlePropertyChange("enableConditions", {
                          ...localProperties?.enableConditions,
                          requiredSwitches: e.target.value
                            .split(",")
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      onBlur={handleBlur}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="switch1, switch2, switch3"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Message si conditions non remplies
                    </label>
                    <input
                      type="text"
                      value={
                        localProperties?.enableConditions?.failMessage || ""
                      }
                      onChange={(e) =>
                        handlePropertyChange("enableConditions", {
                          ...localProperties?.enableConditions,
                          failMessage: e.target.value,
                        })
                      }
                      onBlur={handleBlur}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="Message personnalisé quand les conditions ne sont pas remplies"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Advanced Settings Section */}
          <div className="border border-gray-200 dark:border-gray-700 rounded-lg">
            <button
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="w-full flex items-center justify-between p-3 text-left hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              <div className="flex items-center space-x-2">
                <Settings className="h-4 w-4" />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Réglages avancés
                </span>
              </div>
              {showAdvanced ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>

            {showAdvanced && (
              <div className="p-3 border-t border-gray-200 dark:border-gray-700 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Position X
                    </label>
                    <input
                      type="number"
                      value={obj.x || 0}
                      onChange={(e) =>
                        updateInteractiveObject(objectId, {
                          x: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Position Y
                    </label>
                    <input
                      type="number"
                      value={obj.y || 0}
                      onChange={(e) =>
                        updateInteractiveObject(objectId, {
                          y: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Largeur
                    </label>
                    <input
                      type="number"
                      value={obj.width || 0}
                      onChange={(e) =>
                        updateInteractiveObject(objectId, {
                          width: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Hauteur
                    </label>
                    <input
                      type="number"
                      value={obj.height || 0}
                      onChange={(e) =>
                        updateInteractiveObject(objectId, {
                          height: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Delete Confirmation Dialog */}
        {showDeleteConfirm && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-sm w-full p-6">
              <div className="flex items-center space-x-3 mb-4">
                <div className="p-2 bg-red-100 dark:bg-red-900/20 rounded-lg">
                  <Trash2 className="h-6 w-6 text-red-600 dark:text-red-400" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Supprimer l'objet
                </h3>
              </div>

              <p className="text-gray-600 dark:text-gray-300 mb-6">
                êtes-vous sûr de vouloir supprimer "{obj.properties.name}" ?
                Cette action ne peut pas être annulée.
              </p>

              <div className="flex items-center space-x-3">
                <button
                  onClick={handleConfirmDelete}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  Supprimer l'objet
                </button>
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white transition-colors"
                >
                  Annuler
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
