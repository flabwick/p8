'use client';

import React from 'react';

export default function RootWorkspacePage() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center">
      <div className="w-20 h-20 bg-surface-deep border-2 border-dashed border-ink-light/30 rounded-full flex items-center justify-center mb-6">
        <svg className="h-10 w-10 text-ink-light/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
        </svg>
      </div>
      <h2 className="text-2xl font-bold text-ink mb-2">Select a canvas</h2>
      <p className="text-ink-light max-w-sm">
        Choose a canvas from the shelf or library to get started, or create a new one using the [+] button.
      </p>
    </div>
  );
}
