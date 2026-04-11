import { RefreshBlock } from '@/contracts/blocks/refresh';

interface RefreshBlockProps {
  block: RefreshBlock;
  onUpdate: (payload: Partial<RefreshBlock['payload']>) => void;
  onStateToggle: (key: keyof RefreshBlock['state']) => void;
}

export function RefreshBlockComponent({ block }: RefreshBlockProps) {
  const lastRefreshed = block.payload.lastRefreshed
    ? new Date(block.payload.lastRefreshed).toLocaleTimeString()
    : 'Never';

  return (
    <div className="p-2">
      <p className="text-sm text-ink">
        Last refreshed: {lastRefreshed}
      </p>
    </div>
  );
}
