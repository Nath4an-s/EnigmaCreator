import React, { useCallback, useMemo } from 'react';
import { InteractiveObject } from '../../types';

interface InteractiveObjectRendererProps {
  obj: InteractiveObject;
  isSelected: boolean;
  isDragged: boolean;
  draggedPosition?: { x: number; y: number };
  selectedTool: 'select' | 'rectangle' | 'circle' | 'drag';
  onMouseDown: (e: React.MouseEvent, objectId: string) => void;
  onClick: (objectId: string) => void;
  showLabels?: boolean;
}

export const InteractiveObjectRenderer = React.memo<InteractiveObjectRendererProps>(({
  obj,
  isSelected,
  isDragged,
  draggedPosition,
  selectedTool,
  onMouseDown,
  onClick,
  showLabels = true,
}) => {
  // Memoized position calculation
  const displayPosition = useMemo(() => {
    if (isDragged && draggedPosition) {
      return draggedPosition;
    }
    return { x: obj.x, y: obj.y };
  }, [isDragged, draggedPosition, obj.x, obj.y]);

  // Memoized style object
  const objectStyle = useMemo(() => ({
    left: displayPosition.x,
    top: displayPosition.y,
    width: obj.width,
    height: obj.height,
    transform: obj.properties?.spriteScale
      ? `scale(${obj.properties.spriteScale})`
      : undefined,
    transition: isDragged ? 'none' : 'all 0.2s ease',
    backgroundImage: obj.properties?.sprite
      ? `url(${obj.properties.sprite})`
      : undefined,
    backgroundSize: 'contain',
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
    borderRadius: obj.shape === 'circle' ? '50%' : '4px',
    zIndex: isSelected ? 10 : 1,
  }), [
    displayPosition,
    obj.width,
    obj.height,
    obj.shape,
    obj.properties?.sprite,
    obj.properties?.spriteScale,
    isDragged,
    isSelected,
  ]);

  // Memoized CSS classes
  const cssClasses = useMemo(() => {
    const baseClasses = [
      'absolute',
      'border-2',
      'transition-all',
      'duration-200',
    ];

    // Border and background classes
    if (isSelected) {
      baseClasses.push(
        'border-primary-500',
        'bg-primary-100/50',
        'shadow-lg'
      );
    } else {
      baseClasses.push(
        'border-primary-300',
        'bg-primary-50/30',
        'hover:border-primary-400',
        'hover:shadow-md'
      );
    }

    // Cursor classes based on tool
    switch (selectedTool) {
      case 'select':
        baseClasses.push('cursor-pointer');
        break;
      case 'drag':
        baseClasses.push(isDragged ? 'cursor-grabbing' : 'cursor-grab');
        break;
      default:
        baseClasses.push('pointer-events-none');
        break;
    }

    // Shape-specific classes
    if (obj.shape === 'circle') {
      baseClasses.push('rounded-full', 'overflow-hidden');
    } else {
      baseClasses.push('rounded', 'overflow-hidden');
    }

    return baseClasses.join(' ');
  }, [isSelected, selectedTool, isDragged, obj.shape]);

  // Memoized event handlers
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onMouseDown(e, obj.id);
  }, [obj.id, onMouseDown]);

  const handleClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    onClick(obj.id);
  }, [obj.id, onClick]);

  // Memoized action type color
  const actionTypeColor = useMemo(() => {
    switch (obj.properties.actionType) {
      case 'collect':
        return 'bg-green-600';
      case 'scene_change':
        return 'bg-blue-600';
      case 'password':
        return 'bg-orange-600';
      case 'use_item':
        return 'bg-purple-600';
      case 'sequence':
        return 'bg-indigo-600';
      case 'switch':
        return 'bg-yellow-600';
      case 'dialog':
        return 'bg-cyan-600';
      default:
        return 'bg-gray-600';
    }
  }, [obj.properties.actionType]);

  // Memoized icon for action type
  const actionTypeIcon = useMemo(() => {
    switch (obj.properties.actionType) {
      case 'collect':
        return '📦';
      case 'scene_change':
        return '🚪';
      case 'password':
        return '🔒';
      case 'use_item':
        return '🔧';
      case 'sequence':
        return '🔢';
      case 'switch':
        return '🔌';
      case 'dialog':
        return '💬';
      default:
        return '⭐';
    }
  }, [obj.properties.actionType]);

  return (
    <div
      className={cssClasses}
      style={objectStyle}
      onMouseDown={handleMouseDown}
      onClick={handleClick}
      data-object-id={obj.id}
      data-object-type={obj.properties.actionType}
    >
      {/* Object content area */}
      {!obj.properties?.sprite && (
        <div className="w-full h-full flex items-center justify-center text-2xl opacity-50">
          {actionTypeIcon}
        </div>
      )}

      {/* Selection handles for resize */}
      {isSelected && selectedTool === 'select' && (
        <>
          {/* Corner resize handles */}
          <div
            className="absolute w-3 h-3 bg-primary-500 border-2 border-white rounded-full cursor-nwse-resize"
            style={{ left: -6, top: -6 }}
          />
          <div
            className="absolute w-3 h-3 bg-primary-500 border-2 border-white rounded-full cursor-nesw-resize"
            style={{ right: -6, top: -6 }}
          />
          <div
            className="absolute w-3 h-3 bg-primary-500 border-2 border-white rounded-full cursor-nesw-resize"
            style={{ left: -6, bottom: -6 }}
          />
          <div
            className="absolute w-3 h-3 bg-primary-500 border-2 border-white rounded-full cursor-nwse-resize"
            style={{ right: -6, bottom: -6 }}
          />
        </>
      )}

      {/* Labels */}
      {showLabels && isSelected && (
        <>
          {/* Object name label */}
          <div className="absolute -top-8 left-0 z-20">
            <div className="bg-primary-600 text-white px-2 py-1 rounded text-xs font-medium whitespace-nowrap shadow-lg">
              {obj.properties.name}
            </div>
          </div>

          {/* Action type label */}
          <div className="absolute -bottom-8 left-0 z-20">
            <div className={`${actionTypeColor} text-white px-2 py-1 rounded text-xs font-medium whitespace-nowrap shadow-lg flex items-center gap-1`}>
              <span>{actionTypeIcon}</span>
              <span>{obj.properties.actionType}</span>
            </div>
          </div>
        </>
      )}

      {/* Conditional indicators */}
      {obj.properties.isHidden && (
        <div className="absolute top-1 right-1 w-4 h-4 bg-yellow-500 rounded-full flex items-center justify-center text-xs">
          👁️
        </div>
      )}

      {obj.properties.enableConditions && (
        <div className="absolute top-1 left-1 w-4 h-4 bg-orange-500 rounded-full flex items-center justify-center text-xs">
          🔒
        </div>
      )}

      {obj.properties.deleteWhenComplete && (
        <div className="absolute bottom-1 right-1 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center text-xs">
          🗑️
        </div>
      )}

      {/* Loading overlay for creating objects */}
      {isDragged && (
        <div className="absolute inset-0 bg-primary-200/50 flex items-center justify-center rounded-inherit">
          <div className="animate-pulse text-primary-700">
            Moving...
          </div>
        </div>
      )}
    </div>
  );
});

InteractiveObjectRenderer.displayName = 'InteractiveObjectRenderer';
