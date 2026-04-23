import { PromptBlock } from '@/contracts/blocks/prompt';
import { BlockState } from '@/contracts/block';

interface PromptBlockProps {
  block: PromptBlock;
  onUpdate: (payload: Partial<PromptBlock['payload']>) => void;
  onStateToggle: (state: BlockState) => void;
}

export function PromptBlockComponent({ block }: PromptBlockProps) {
  return (
    <div className="p-2">
      <p className="text-sm text-ink">
        {block.payload.content || 'Enter a prompt...'}
      </p>
    </div>
  );
}
