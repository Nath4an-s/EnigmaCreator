import React from 'react';
import { X } from 'lucide-react';
import { InventoryItem } from '../../types';

interface ItemDetailsModalProps {
  item: InventoryItem;
  onClose: () => void;
}

export const ItemDetailsModal: React.FC<ItemDetailsModalProps> = ({ item, onClose }) => {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-md w-full p-6 animate-bounce-in">
        <div className="flex items-center justify-between mb-4">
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

        <div className="space-y-4">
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
              <p className="text-sm">{item.description}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}; 