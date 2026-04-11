'use client';

import React from 'react';

export interface BlockTypeInfo {
  type: string;
  label: string;
  description: string;
  icon: React.ReactNode;
}

interface BlockTypesListProps {
  blockTypes: BlockTypeInfo[];
  className?: string;
  onBlockTypeClick?: (type: string) => void;
  activeType?: string | null;
}

export default function BlockTypesList({ blockTypes, className = '', onBlockTypeClick, activeType }: BlockTypesListProps) {
  return (
    <div
      className={[
        'flex flex-col gap-3',
        'w-full',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {blockTypes.map((blockType) => {
        const isActive = activeType === blockType.type;
        const clickable = typeof onBlockTypeClick === 'function';

        return (
          <div
            key={blockType.type}
            onClick={clickable ? () => onBlockTypeClick(blockType.type) : undefined}
            className={[
              'relative',
              'flex items-start gap-3',
              'w-full',
              'min-w-0',
              'bg-surface-raised',
              'border-2 border-solid',
              clickable ? 'cursor-pointer transition-colors duration-150' : '',
              isActive
                ? 'border-primary bg-primary/5'
                : 'border-ink-light',
              clickable && !isActive ? 'hover:border-primary/50 hover:bg-surface-deep/50' : '',
              'px-3 py-2.5',
            ].join(' ')}
          >
            {/* Icon */}
            <div
              className={[
                'shrink-0',
                'flex items-center justify-center',
                'w-8 h-8',
                'bg-surface-deep',
                'border border-solid border-ink-light',
              ].join(' ')}
            >
              {blockType.icon}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline gap-2 mb-0.5">
                <span
                  className={[
                    'text-[10px] font-bold uppercase tracking-wider',
                    isActive ? 'text-primary' : 'text-ink-muted',
                    'px-1.5 py-0.5',
                    'bg-surface-deep',
                    'border border-solid border-ink-light',
                  ].join(' ')}
                >
                  {blockType.type}
                </span>
                <h3 className="text-sm font-bold text-ink truncate">
                  {blockType.label}
                </h3>
              </div>
              <p className="text-xs text-ink-muted leading-relaxed">
                {blockType.description}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
