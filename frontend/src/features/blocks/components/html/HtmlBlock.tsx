import { HtmlBlock } from '@/contracts/blocks/html';

interface HtmlBlockProps {
  block: HtmlBlock;
  onUpdate: (payload: Partial<HtmlBlock['payload']>) => void;
  onStateToggle: (key: keyof HtmlBlock['state']) => void;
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
