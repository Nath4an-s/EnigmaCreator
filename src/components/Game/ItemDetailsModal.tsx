import React from 'react';
import { X } from 'lucide-react';
import { InventoryItem } from '../../types';

interface ItemDetailsModalProps {
  item: InventoryItem;
  onClose: () => void;
  isFullscreen?: boolean;
}

export const ItemDetailsModal: React.FC<ItemDetailsModalProps> = ({ item, onClose, isFullscreen = false }) => {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div
        className={`bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full ${isFullscreen ? 'h-full max-w-full max-h-full' : 'max-w-md'} p-0 animate-bounce-in flex flex-col`}
        style={{
          maxHeight: isFullscreen ? '100vh' : '90vh',
          height: isFullscreen ? '100vh' : undefined,
        }}
      >
        <div className="flex items-center justify-between mb-4 p-6 pb-2">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            {item.name}
          </h3>
          <button
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 pb-6 space-y-4">
          {item.sprite && (
            <div className="relative bg-gray-100 dark:bg-gray-700 rounded-lg p-4 w-full aspect-square">
              <img
                src={item.sprite}
                alt={item.name}
                className="w-full h-full object-contain"
                style={{
                  transform: item.spriteScale ? `scale(${item.spriteScale})` : undefined,
                  transformOrigin: 'center',
                }}
              />
            </div>
          )}

          {item.description && (
            <div className="text-gray-700 dark:text-gray-300">
              <p className="text-sm whitespace-pre-line break-words">{item.description}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}; 