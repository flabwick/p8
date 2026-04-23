import { CodeBlock } from '@/contracts/blocks/code';
import { BlockState } from '@/contracts/block';

interface CodeBlockProps {
  block: CodeBlock;
  onUpdate: (payload: Partial<CodeBlock['payload']>) => void;
  onStateToggle: (state: BlockState) => void;
}

export function CodeBlockComponent({ block }: CodeBlockProps) {
  return (
    <div className="p-2">
      <pre className="text-sm text-ink font-mono whitespace-pre-wrap">
        {block.payload.code || '// Enter code here'}
      </pre>
    </div>
  );
}
