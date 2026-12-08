import React from "react";
import type {
  EditorTool,
  InteractiveObject as InteractiveObjectType,
  ResizeDirection,
} from "../../../types";

interface InteractiveObjectProps {
  /** Object with its displayed position/size (already includes drag/resize previews). */
  object: InteractiveObjectType;
  isSelected: boolean;
  selectedTool: EditorTool;
  isDragged: boolean;
  isResizing: boolean;
  onMouseDown: (e: React.MouseEvent, objectId: string) => void;
  onClick: (objectId: string) => void;
  onResizeMouseDown: (
    e: React.MouseEvent,
    objectId: string,
    direction: ResizeDirection,
  ) => void;
}

const RESIZE_HANDLES: {
  direction: ResizeDirection;
  position: React.CSSProperties;
  cursor: string;
}[] = [
  { direction: "nw", position: { left: -6, top: -6 }, cursor: "nwse-resize" },
  { direction: "ne", position: { right: -6, top: -6 }, cursor: "nesw-resize" },
  { direction: "sw", position: { left: -6, bottom: -6 }, cursor: "nesw-resize" },
  { direction: "se", position: { right: -6, bottom: -6 }, cursor: "nwse-resize" },
];

const CURSORS: Record<EditorTool, string> = {
  select: "default",
  drag: "move",
  rectangle: "crosshair",
  circle: "crosshair",
};

export const InteractiveObject: React.FC<InteractiveObjectProps> = ({
  object,
  isSelected,
  selectedTool,
  isDragged,
  isResizing,
  onMouseDown,
  onClick,
  onResizeMouseDown,
}) => {
  const { properties } = object;
  const showHandles = isResizing || (isSelected && selectedTool === "select");

  return (
    <div
      className={`absolute border-2 transition-all ${
        isSelected
          ? "border-primary-500 bg-primary-100/50"
          : "border-primary-300 bg-primary-50/30 hover:border-primary-400"
      } ${object.shape === "circle" ? "rounded-full" : "rounded"}`}
      style={{
        left: object.x,
        top: object.y,
        width: object.width,
        height: object.height,
        cursor: CURSORS[selectedTool],
        transform: isDragged
          ? "none"
          : properties?.spriteScale
            ? `scale(${properties.spriteScale})`
            : undefined,
        transition: isDragged || isResizing ? "none" : undefined,
        backgroundImage: properties?.sprite ? `url(${properties.sprite})` : undefined,
        backgroundSize: "contain",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        zIndex: isResizing ? 30 : "auto",
      }}
      onMouseDown={(e) => onMouseDown(e, object.id)}
      onClick={() => onClick(object.id)}
    >
      <div className="absolute -top-6 left-0 text-xs bg-primary-600 text-white px-2 py-1 rounded text-nowrap">
        {properties.name}
      </div>
      <div className="absolute -bottom-6 left-0 text-xs bg-gray-600 text-white px-2 py-1 rounded text-nowrap">
        {properties.actionType}
      </div>

      {showHandles &&
        RESIZE_HANDLES.map(({ direction, position, cursor }) => (
          <div
            key={direction}
            className="absolute w-3 h-3 bg-primary-500 border-2 border-white rounded-full z-10"
            style={{ ...position, cursor }}
            onMouseDown={(e) => onResizeMouseDown(e, object.id, direction)}
          />
        ))}
    </div>
  );
};
