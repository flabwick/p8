import { PromptBlock } from '@/contracts/blocks/prompt';

interface PromptBlockProps {
  block: PromptBlock;
  onUpdate: (payload: Partial<PromptBlock['payload']>) => void;
  onStateToggle: (key: keyof PromptBlock['state']) => void;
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
