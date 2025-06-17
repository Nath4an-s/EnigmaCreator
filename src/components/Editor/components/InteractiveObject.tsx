import React from "react";

interface InteractiveObjectProps {
  object: {
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
    shape: "rectangle" | "circle";
    properties: {
      name: string;
      actionType: string;
      sprite?: string;
      spriteScale?: number;
    };
  };
  isSelected: boolean;
  selectedTool: "select" | "rectangle" | "circle" | "drag";
  isDragged?: boolean;
  draggedPosition?: { x: number; y: number };
  isResizing?: boolean;
  resizingData?: {
    newX: number;
    newY: number;
    newWidth: number;
    newHeight: number;
  };
  onMouseDown: (e: React.MouseEvent, objectId: string) => void;
  onClick: (objectId: string) => void;
  onResizeMouseDown: (
    e: React.MouseEvent,
    objectId: string,
    direction: "nw" | "ne" | "sw" | "se"
  ) => void;
}

export const InteractiveObject: React.FC<InteractiveObjectProps> = ({
  object,
  isSelected,
  selectedTool,
  isDragged,
  draggedPosition,
  isResizing,
  resizingData,
  onMouseDown,
  onClick,
  onResizeMouseDown,
}) => {
  const displayX = isDragged && draggedPosition ? draggedPosition.x : object.x;
  const displayY = isDragged && draggedPosition ? draggedPosition.y : object.y;
  const displayWidth = isResizing && resizingData ? resizingData.newWidth : object.width;
  const displayHeight = isResizing && resizingData ? resizingData.newHeight : object.height;
  const displayXPos = isResizing && resizingData ? resizingData.newX : displayX;
  const displayYPos = isResizing && resizingData ? resizingData.newY : displayY;

  const getCursor = () => {
    if (selectedTool === "select") return "default";
    if (selectedTool === "drag") return "move";
    return "pointer-events-none";
  };

  const ResizeHandle: React.FC<{
    direction: "nw" | "ne" | "sw" | "se";
    position: React.CSSProperties;
    cursor: string;
  }> = ({ direction, position, cursor }) => (
    <div
      className={`absolute w-3 h-3 bg-primary-500 border-2 border-white rounded-full z-10`}
      style={{ ...position, cursor }}
      onMouseDown={(e) => onResizeMouseDown(e, object.id, direction)}
    />
  );

  return (
    <div
      className={`absolute border-2 transition-all ${
        isSelected
          ? "border-primary-500 bg-primary-100/50"
          : "border-primary-300 bg-primary-50/30 hover:border-primary-400"
      } ${
        object.shape === "circle" ? "rounded-full" : "rounded"
      }`}
      style={{
        left: displayXPos,
        top: displayYPos,
        width: displayWidth,
        height: displayHeight,
        cursor: getCursor(),
        transform: isDragged
          ? "none"
          : object.properties?.spriteScale
            ? `scale(${object.properties.spriteScale})`
            : undefined,
        transition: isDragged || isResizing ? "none" : undefined,
        backgroundImage: object.properties?.sprite
          ? `url(${object.properties.sprite})`
          : undefined,
        backgroundSize: "contain",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        zIndex: isResizing ? 30 : "auto",
      }}
      onMouseDown={(e) => onMouseDown(e, object.id)}
      onClick={() => onClick(object.id)}
    >
      {/* Object Labels */}
      <div className="absolute -top-6 left-0 text-xs bg-primary-600 text-white px-2 py-1 rounded text-nowrap">
        {object.properties.name}
      </div>
      <div className="absolute -bottom-6 left-0 text-xs bg-gray-600 text-white px-2 py-1 rounded text-nowrap">
        {object.properties.actionType}
      </div>

      {/* Resize Handles - only show when selected and in select mode */}
      {isSelected && selectedTool === "select" && !isResizing && (
        <>
          {/* Nord-Ouest */}
          <ResizeHandle
            direction="nw"
            position={{ left: -6, top: -6 }}
            cursor="nwse-resize"
          />
          {/* Nord-Est */}
          <ResizeHandle
            direction="ne"
            position={{ right: -6, top: -6 }}
            cursor="nesw-resize"
          />
          {/* Sud-Ouest */}
          <ResizeHandle
            direction="sw"
            position={{ left: -6, bottom: -6 }}
            cursor="nesw-resize"
          />
          {/* Sud-Est */}
          <ResizeHandle
            direction="se"
            position={{ right: -6, bottom: -6 }}
            cursor="nwse-resize"
          />
        </>
      )}

      {/* Special handling for resizing state */}
      {isResizing && (
        <>
          {/* Nord-Ouest */}
          <ResizeHandle
            direction="nw"
            position={{ left: -6, top: -6 }}
            cursor="nwse-resize"
          />
          {/* Nord-Est */}
          <ResizeHandle
            direction="ne"
            position={{ right: -6, top: -6 }}
            cursor="nesw-resize"
          />
          {/* Sud-Ouest */}
          <ResizeHandle
            direction="sw"
            position={{ left: -6, bottom: -6 }}
            cursor="nesw-resize"
          />
          {/* Sud-Est */}
          <ResizeHandle
            direction="se"
            position={{ right: -6, bottom: -6 }}
            cursor="nwse-resize"
          />
        </>
      )}
    </div>
  );
};
