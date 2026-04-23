import { HtmlBlock } from '@/contracts/blocks/html';
import { BlockState } from '@/contracts/block';

interface HtmlBlockProps {
  block: HtmlBlock;
  onUpdate: (payload: Partial<HtmlBlock['payload']>) => void;
  onStateToggle: (state: BlockState) => void;
}

export function HtmlBlockComponent({ block }: HtmlBlockProps) {
  return (
    <div className="p-2">
      <p className="text-sm text-ink font-mono">
        {block.payload.content || '<!-- Enter HTML here -->'}
      </p>
    </div>
  );
}
