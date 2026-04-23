'use client';

import React, { useState } from 'react';
import { useCanvasStore } from '@/stores/canvasStore';

interface CardInsertButtonProps {
  canvasId: string;
  position: number;
  variant?: 'above' | 'between' | 'below';
  className?: string;
}

export default function CardInsertButton({ 
  canvasId, 
  position, 
  variant = 'between',
  className = ''
}: CardInsertButtonProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const insertCard = useCanvasStore((state) => state.insertCard);

  const handleInsert = async () => {
    if (isLoading) return;
    
    setIsLoading(true);
    try {
      await insertCard(canvasId, position, {});
    } catch (error) {
      console.error('Failed to insert card:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // More visible initial state with enhanced hover
  const baseClasses = `
    flex items-center justify-center 
    ${isHovered ? 'w-5 h-5' : 'w-3 h-3'} rounded-full 
    transition-all duration-300 ease-in-out
    border border-dashed
    cursor-pointer
    ${isHovered 
      ? 'bg-gray-50 border-gray-400 scale-125 shadow-sm' 
      : 'bg-gray-50 border-gray-300 scale-100'
    }
    ${isLoading ? 'opacity-40 cursor-not-allowed' : ''}
    ${className}
  `;

  const iconClasses = `
    text-gray-500 transition-all duration-300
    ${isHovered ? 'text-gray-600' : ''}
    ${isLoading ? 'animate-pulse' : ''}
  `;

  return (
    <div className="relative h-5 flex justify-center">
      <div className="absolute inset-x-0 flex items-center justify-center">
        <button
          className={`
            flex items-center justify-center
            ${isHovered ? 'w-5 h-5' : 'w-3 h-3'} rounded-full 
            transition-all duration-300 ease-in-out
            border border-dashed
            cursor-pointer
            ${isHovered 
              ? 'bg-gray-50 border-gray-300 scale-125 shadow-sm' 
              : 'bg-transparent border-gray-200 scale-100'
            }
            ${isLoading ? 'opacity-40 cursor-not-allowed' : ''}
            ${className}
          `}
          onClick={handleInsert}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          disabled={isLoading}
          title={`Insert card ${variant === 'above' ? 'above' : variant === 'below' ? 'below' : 'here'}`}
          aria-label={`Insert card ${variant === 'above' ? 'above' : variant === 'below' ? 'here' : 'here'}`}
        >
        {isLoading ? (
          <svg 
            className={`${iconClasses} ${isHovered ? 'w-3 h-3' : 'w-2 h-2'} animate-spin`} 
            fill="none" 
            viewBox="0 0 24 24"
          >
            <circle 
              className="opacity-25" 
              cx="12" 
              cy="12" 
              r="10" 
              stroke="currentColor" 
              strokeWidth="4"
            />
            <path 
              className="opacity-75" 
              fill="currentColor" 
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        ) : (
          <svg 
            className={`${iconClasses} ${isHovered ? 'w-3 h-3' : 'w-2 h-2'}`} 
            fill="none" 
            viewBox="0 0 24 24" 
            stroke="currentColor" 
            strokeWidth="1.5"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              d="M12 4v16m8-8H4" 
            />
          </svg>
        )}
        </button>
      </div>
    </div>
  );
}
