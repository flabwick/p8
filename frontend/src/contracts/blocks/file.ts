import { BaseBlock } from '../block';

export interface FilePayload {
  url: string;
  name: string;
  mimeType: string;
}

export type FileBlock = BaseBlock<'file', FilePayload>;
