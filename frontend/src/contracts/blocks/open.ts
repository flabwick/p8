import { BaseBlock } from '../block';

export interface OpenPayload {
  searchQuery: string;
  activeTab: 'shelf' | 'library';
}

export type OpenBlock = BaseBlock<'open', OpenPayload>;
