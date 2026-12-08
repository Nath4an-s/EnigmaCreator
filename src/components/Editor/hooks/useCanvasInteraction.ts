import { useState, useRef, useCallback, useEffect } from "react";
import { useGameStore } from "../../../stores/gameStore";
import type {
  DraggedObject,
  EditorTool,
  ResizeDirection,
  ResizingObject,
} from "../../../types";

interface CanvasInteractionState {
  selectedTool: EditorTool;
  selectedObject: string | null;
  isDrawing: boolean;
  startPos: { x: number; y: number };
  currentPos: { x: number; y: number };
  hasMoved: boolean;
  isDragging: boolean;
  dragOffset: { x: number; y: number };
  draggedObject: DraggedObject | null;
  isResizing: boolean;
  resizeDirection: ResizeDirection | null;
  resizingObject: ResizingObject | null;
}

export const useCanvasInteraction = (selectedTool: EditorTool) => {
  const { currentScene, updateInteractiveObject } = useGameStore();

  const [state, setState] = useState<CanvasInteractionState>({
    selectedTool: selectedTool,
    selectedObject: null,
    isDrawing: false,
    startPos: { x: 0, y: 0 },
    currentPos: { x: 0, y: 0 },
    hasMoved: false,
    isDragging: false,
    dragOffset: { x: 0, y: 0 },
    draggedObject: null,
    isResizing: false,
    resizeDirection: null,
    resizingObject: null,
  });

  // Sync selectedTool prop with internal state and cleanup drawing state when needed
  useEffect(() => {
    setState((prev) => {
      const isLeavingDrawingTool =
        (prev.selectedTool === "rectangle" || prev.selectedTool === "circle") &&
        (selectedTool === "select" || selectedTool === "drag");

      if (isLeavingDrawingTool) {
        // Only reset drawing-related state when switching away from drawing tools
        return {
          ...prev,
          selectedTool,
          isDrawing: false,
          startPos: { x: 0, y: 0 },
          currentPos: { x: 0, y: 0 },
          hasMoved: false,
        };
      }

      return { ...prev, selectedTool };
    });
  }, [selectedTool]);

  const canvasRef = useRef<HTMLDivElement>(null);
  const mouseMoveHandler = useRef<((e: MouseEvent) => void) | null>(null);
  const mouseUpHandler = useRef<(() => void) | null>(null);

  const setSelectedObject = useCallback((objectId: string | null) => {
    setState((prev) => ({ ...prev, selectedObject: objectId }));
  }, []);

  // Canvas drawing handlers
  const handleCanvasMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (!currentScene || selectedTool === "select" || selectedTool === "drag")
        return;

      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;

      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      setState((prev) => ({
        ...prev,
        startPos: { x, y },
        isDrawing: true,
        hasMoved: false,
      }));
    },
    [currentScene, selectedTool],
  );

  const handleCanvasMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (
        !state.isDrawing ||
        !currentScene ||
        selectedTool === "select" ||
        selectedTool === "drag"
      )
        return;

      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;

      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      setState((prev) => ({
        ...prev,
        currentPos: { x, y },
        hasMoved: true,
      }));
    },
    [state.isDrawing, currentScene, selectedTool],
  );

  // Object dragging handlers
  const handleObjectMouseDown = useCallback(
    (e: React.MouseEvent, objectId: string) => {
      if (selectedTool !== "drag") return;

      const obj = currentScene?.interactiveObjects.find(
        (o) => o.id === objectId,
      );
      if (!obj) return;

      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;

      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      setState((prev) => ({
        ...prev,
        dragOffset: {
          x: mouseX - obj.x,
          y: mouseY - obj.y,
        },
        draggedObject: {
          id: objectId,
          x: obj.x,
          y: obj.y,
        },
        isDragging: true,
        selectedObject: objectId,
      }));

      e.stopPropagation();
    },
    [selectedTool, currentScene],
  );

  const handleObjectMouseMove = useCallback(
    (e: MouseEvent) => {
      const dragged = state.draggedObject;
      if (!state.isDragging || !currentScene || !dragged || !canvasRef.current)
        return;

      const rect = canvasRef.current.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const obj = currentScene.interactiveObjects.find(
        (o) => o.id === dragged.id,
      );
      if (!obj) return;

      const newX = Math.max(
        0,
        Math.min(mouseX - state.dragOffset.x, currentScene.width - obj.width),
      );
      const newY = Math.max(
        0,
        Math.min(mouseY - state.dragOffset.y, currentScene.height - obj.height),
      );

      setState((prev) => ({
        ...prev,
        draggedObject: prev.draggedObject
          ? {
              ...prev.draggedObject,
              x: Math.round(newX),
              y: Math.round(newY),
            }
          : null,
      }));
    },
    [state.isDragging, currentScene, state.draggedObject, state.dragOffset],
  );

  const handleObjectMouseUp = useCallback(async () => {
    if (!state.draggedObject) return;

    try {
      await updateInteractiveObject(state.draggedObject.id, {
        x: state.draggedObject.x,
        y: state.draggedObject.y,
      });
    } catch (err) {
      console.error("Failed to update object position:", err);
    }

    setState((prev) => ({
      ...prev,
      isDragging: false,
      draggedObject: null,
    }));
  }, [state.draggedObject, updateInteractiveObject]);

  // Object resizing handlers
  const handleResizeMouseDown = useCallback(
    (
      e: React.MouseEvent,
      objectId: string,
      direction: ResizeDirection,
    ) => {
      if (selectedTool !== "select") return;
      e.stopPropagation();

      const obj = currentScene?.interactiveObjects.find(
        (o) => o.id === objectId,
      );
      if (!obj || !canvasRef.current) return;

      setState((prev) => ({
        ...prev,
        isResizing: true,
        resizeDirection: direction,
        resizingObject: {
          id: objectId,
          startX: obj.x,
          startY: obj.y,
          startWidth: obj.width,
          startHeight: obj.height,
          newX: obj.x,
          newY: obj.y,
          newWidth: obj.width,
          newHeight: obj.height,
        },
      }));
    },
    [selectedTool, currentScene],
  );

  const handleResizeMouseMove = useCallback(
    (e: MouseEvent) => {
      if (
        !state.isResizing ||
        !state.resizeDirection ||
        !state.resizingObject ||
        !currentScene ||
        !canvasRef.current
      )
        return;

      const rect = canvasRef.current.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      let newX = state.resizingObject.startX;
      let newY = state.resizingObject.startY;
      let newWidth = state.resizingObject.startWidth;
      let newHeight = state.resizingObject.startHeight;

      switch (state.resizeDirection) {
        case "nw":
          newWidth =
            state.resizingObject.startWidth +
            (state.resizingObject.startX - mouseX);
          newHeight =
            state.resizingObject.startHeight +
            (state.resizingObject.startY - mouseY);
          newX = mouseX;
          newY = mouseY;
          break;
        case "ne":
          newWidth = mouseX - state.resizingObject.startX;
          newHeight =
            state.resizingObject.startHeight +
            (state.resizingObject.startY - mouseY);
          newY = mouseY;
          break;
        case "sw":
          newWidth =
            state.resizingObject.startWidth +
            (state.resizingObject.startX - mouseX);
          newX = mouseX;
          newHeight = mouseY - state.resizingObject.startY;
          break;
        case "se":
          newWidth = mouseX - state.resizingObject.startX;
          newHeight = mouseY - state.resizingObject.startY;
          break;
      }

      // Minimum size constraints
      newWidth = Math.max(20, newWidth);
      newHeight = Math.max(20, newHeight);

      setState((prev) => ({
        ...prev,
        resizingObject: prev.resizingObject
          ? { ...prev.resizingObject, newX, newY, newWidth, newHeight }
          : null,
      }));
    },
    [
      state.isResizing,
      state.resizeDirection,
      state.resizingObject,
      currentScene,
    ],
  );

  const handleResizeMouseUp = useCallback(async () => {
    if (!state.isResizing || !state.resizeDirection || !state.resizingObject)
      return;

    const { id, newX, newY, newWidth, newHeight } = state.resizingObject;
    try {
      await updateInteractiveObject(id, {
        x: Math.round(newX),
        y: Math.round(newY),
        width: Math.round(newWidth),
        height: Math.round(newHeight),
      });
    } catch (err) {
      console.error("Failed to resize object:", err);
    }

    setState((prev) => ({
      ...prev,
      isResizing: false,
      resizeDirection: null,
      resizingObject: null,
    }));
  }, [
    state.isResizing,
    state.resizeDirection,
    state.resizingObject,
    updateInteractiveObject,
  ]);

  // Object click handler
  const handleObjectClick = useCallback(
    (objectId: string) => {
      if (selectedTool === "select") {
        setState((prev) => ({
          ...prev,
          selectedObject: prev.selectedObject === objectId ? null : objectId,
        }));
      }
    },
    [selectedTool],
  );

  // Global mouse event listeners
  useEffect(() => {
    if (state.isDragging) {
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
  }, [state.isDragging, handleObjectMouseMove, handleObjectMouseUp]);

  useEffect(() => {
    if (state.isResizing) {
      window.addEventListener("mousemove", handleResizeMouseMove);
      window.addEventListener("mouseup", handleResizeMouseUp);
    }

    return () => {
      if (state.isResizing) {
        window.removeEventListener("mousemove", handleResizeMouseMove);
        window.removeEventListener("mouseup", handleResizeMouseUp);
      }
    };
  }, [state.isResizing, handleResizeMouseMove, handleResizeMouseUp]);

  // Finish drawing and reset state
  const finishDrawing = useCallback(() => {
    setState((prev) => ({
      ...prev,
      isDrawing: false,
    }));
  }, []);

  return {
    // State
    selectedObject: state.selectedObject,
    isDrawing: state.isDrawing,
    startPos: state.startPos,
    currentPos: state.currentPos,
    hasMoved: state.hasMoved,
    draggedObject: state.draggedObject,
    isResizing: state.isResizing,
    resizingObject: state.resizingObject,

    // Refs
    canvasRef,

    // Setters
    setSelectedObject,

    // Handlers
    handleCanvasMouseDown,
    handleCanvasMouseMove,
    handleObjectMouseDown,
    handleObjectClick,
    handleResizeMouseDown,
    finishDrawing,
  };
};
