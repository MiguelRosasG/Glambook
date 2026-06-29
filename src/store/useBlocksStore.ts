import { create } from 'zustand';
import type { TimeBlock, NewTimeBlockInput, UpdateTimeBlockInput } from '@/types';
import { pushBlock, deleteBlockRemote } from '@/services/blocksService';
import { persistDB } from './persistDB';

interface BlocksState {
  blocks: TimeBlock[];
  setBlocks: (blocks: TimeBlock[]) => void;
  addBlock: (input: NewTimeBlockInput) => TimeBlock;
  updateBlock: (input: UpdateTimeBlockInput) => void;
  removeBlock: (id: string) => void;
}

/**
 * Store de los bloqueos de tiempo. Persiste en local (persistDB) y sincroniza
 * con Supabase (pushBlock/deleteBlockRemote), igual que las citas. La tabla
 * `blocks` no tiene dependencias (FK) con otras.
 */
export const useBlocksStore = create<BlocksState>((set, get) => ({
  blocks: [],

  setBlocks: (blocks) => {
    set({ blocks });
    persistDB({ blocks });
  },

  addBlock: (input) => {
    const block: TimeBlock = { ...input, id: crypto.randomUUID(), createdAt: Date.now() };
    const blocks = [...get().blocks, block];
    set({ blocks });
    persistDB({ blocks });
    void pushBlock(block);
    return block;
  },

  updateBlock: (input) => {
    const blocks = get().blocks.map((b) => (b.id === input.id ? { ...b, ...input } : b));
    set({ blocks });
    persistDB({ blocks });
    const updated = blocks.find((b) => b.id === input.id);
    if (updated) void pushBlock(updated);
  },

  removeBlock: (id) => {
    const blocks = get().blocks.filter((b) => b.id !== id);
    set({ blocks });
    persistDB({ blocks });
    void deleteBlockRemote(id);
  },
}));
