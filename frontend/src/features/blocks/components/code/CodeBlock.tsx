import { CodeBlock } from '@/contracts/blocks/code';

interface CodeBlockProps {
  block: CodeBlock;
  onUpdate: (payload: Partial<CodeBlock['payload']>) => void;
  onStateToggle: (key: keyof CodeBlock['state']) => void;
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
