import React from "react";
import { X } from "lucide-react";
import type { InventoryItem } from "../../types";

interface InventoryPanelProps {
  inventory: InventoryItem[];
  isOpen: boolean;
  onClose: () => void;
  onSelect: (item: InventoryItem) => void;
  /** Positioning: "fixed z-50" in fullscreen, "absolute z-40" otherwise. */
  className: string;
}

/** Inventory sidebar sliding in from the right. */
export const InventoryPanel: React.FC<InventoryPanelProps> = ({
  inventory,
  isOpen,
  onClose,
  onSelect,
  className,
}) => (
  <div
    className={`${className} right-0 top-0 h-full w-80 bg-gray-800 bg-opacity-85 border-l border-gray-700 p-4 transition-transform duration-300 ease-in-out`}
    style={{ transform: isOpen ? "translateX(0)" : "translateX(100%)" }}
  >
    <div className="flex items-center justify-between mb-4">
      <h3 className="text-lg font-semibold text-white">Inventaire</h3>
      <button
        onClick={onClose}
        className="p-1 text-gray-400 hover:text-white transition-colors"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
    <div className="space-y-2">
      {inventory.length === 0 ? (
        <p className="text-gray-400 text-center py-8">Aucun objet collecté</p>
      ) : (
        inventory.map((item, index) => (
          <div
            key={`${item.id}-${index}`}
            className="flex items-center space-x-3 p-3 bg-gray-700 rounded-lg hover:bg-gray-600 transition-colors cursor-pointer"
            onClick={() => onSelect(item)}
          >
            {item.sprite ? (
              <div className="w-10 h-10 flex-shrink-0 rounded overflow-hidden bg-gray-600 flex items-center justify-center">
                <img
                  src={item.sprite}
                  alt=""
                  className="object-contain w-full h-full"
                  style={{
                    transform: item.spriteScale
                      ? `scale(${item.spriteScale})`
                      : undefined,
                  }}
                />
              </div>
            ) : (
              <span className="text-2xl">{item.icon}</span>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-white font-medium truncate">{item.name}</p>
              {item.description && (
                <p className="text-gray-400 text-sm truncate">
                  {item.description}
                </p>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  </div>
);
