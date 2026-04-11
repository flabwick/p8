import { BaseBlock } from '../block';

export interface RefreshPayload {
  interval?: number;
  lastRefreshed?: number;
  autoRefresh?: boolean;
}

export type RefreshBlock = BaseBlock<'refresh', RefreshPayload>;
