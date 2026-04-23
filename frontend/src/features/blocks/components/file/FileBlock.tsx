import { FileBlock } from '@/contracts/blocks/file';
import { BlockState } from '@/contracts/block';

interface FileBlockProps {
  block: FileBlock;
  onUpdate: (payload: Partial<FileBlock['payload']>) => void;
  onStateToggle: (state: BlockState) => void;
}

export function FileBlockComponent({ block }: FileBlockProps) {
  return (
    <div className="p-2">
      <p className="text-sm text-ink">
        {block.payload.name || 'No file selected'}
      </p>
    </div>
  );
}
