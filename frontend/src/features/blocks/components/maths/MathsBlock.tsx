import { MathsBlock } from '@/contracts/blocks/maths';

interface MathsBlockProps {
  block: MathsBlock;
  onUpdate: (payload: Partial<MathsBlock['payload']>) => void;
  onStateToggle: (key: keyof MathsBlock['state']) => void;
}

export function MathsBlockComponent({ block }: MathsBlockProps) {
  return (
    <div className="p-2">
      <p className="text-sm text-ink font-mono">
        {block.payload.expression || 'Enter a math expression'}
      </p>
    </div>
  );
}
