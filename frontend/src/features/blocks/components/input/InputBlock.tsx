import { InputBlock } from '@/contracts/blocks/input';
import { BlockState } from '@/contracts/block';

interface InputBlockProps {
  block: InputBlock;
  onUpdate: (payload: Partial<InputBlock['payload']>) => void;
  onStateToggle: (state: BlockState) => void;
}

export function InputBlockComponent({ block }: InputBlockProps) {
  return (
    <div className="p-2">
      <input
        type={block.payload.type || 'text'}
        placeholder={block.payload.placeholder || 'Enter text...'}
        className="w-full px-2 py-1 text-sm border border-ink-light bg-surface text-ink"
      />
    </div>
  );
}
