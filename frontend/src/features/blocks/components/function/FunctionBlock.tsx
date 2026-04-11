import { FunctionBlock } from '@/contracts/blocks/function';

interface FunctionBlockProps {
  block: FunctionBlock;
  onUpdate: (payload: Partial<FunctionBlock['payload']>) => void;
  onStateToggle: (key: keyof FunctionBlock['state']) => void;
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
