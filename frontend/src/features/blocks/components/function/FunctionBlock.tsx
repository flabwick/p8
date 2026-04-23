import { FunctionBlock } from '@/contracts/blocks/function';
import { BlockState } from '@/contracts/block';

interface FunctionBlockProps {
  block: FunctionBlock;
  onUpdate: (payload: Partial<FunctionBlock['payload']>) => void;
  onStateToggle: (state: BlockState) => void;
}

export function FunctionBlockComponent({ block }: FunctionBlockProps) {
  return (
    <div className="p-2">
      <p className="text-sm text-ink font-mono">
        {block.payload.name ? `function ${block.payload.name}()` : 'Define a function'}
      </p>
    </div>
  );
}
