import { Card } from './card';

export interface Canvas {
  id: string;
  title: string;
  cards: Card[];
  lastModified: number;
}
