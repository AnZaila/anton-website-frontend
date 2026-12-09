import { create } from 'zustand';

type NoticeState = {
  message: string;
  tick: number;
  open: boolean;
  show: (message: string) => void;
  close: () => void;
};

export const useNoticeStore = create<NoticeState>((set) => ({
  message: '',
  tick: 0,
  open: false,
  show: (message) => set((state) => ({ message, tick: state.tick + 1, open: true })),
  close: () => set((state) => (state.open ? { open: false } : state)),
}));

export function showNotice(message: string) {
  useNoticeStore.getState().show(message);
}
