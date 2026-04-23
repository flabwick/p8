'use client';

import React, { useEffect } from 'react';
import { useCanvasStore } from '@/stores/canvasStore';
import CanvasView from '@/features/canvas/CanvasView';
import { useParams } from 'next/navigation';

export default function CanvasPage() {
  const params = useParams();
  const id = params.id as string;
  const loadCanvas = useCanvasStore((state) => state.loadCanvas);

  useEffect(() => {
    if (id) {
      loadCanvas(id);
    }
  }, [id, loadCanvas]);

  return <CanvasView id={id} />;
}
