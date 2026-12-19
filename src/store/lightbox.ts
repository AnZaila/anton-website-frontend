import { create } from 'zustand';

export type LightboxItem = {
  src: string;
  alt?: string;
  sourceEl?: HTMLImageElement | null;
};

type LightboxState = {
  items: LightboxItem[];
  index: number;
  open: boolean;
  openGallery: (items: LightboxItem[], index?: number) => void;
  setIndex: (index: number) => void;
  clear: () => void;
};

export const useLightboxStore = create<LightboxState>((set) => ({
  items: [],
  index: 0,
  open: false,
  openGallery: (items, index = 0) => {
    if (items.length === 0) return;
    const clamped = Math.min(Math.max(0, index), items.length - 1);
    set({ items, index: clamped, open: true });
  },
  setIndex: (index) =>
    set((state) => {
      if (state.items.length === 0) return state;
      const next = (index + state.items.length) % state.items.length;
      return { index: next };
    }),
  clear: () => set({ items: [], index: 0, open: false }),
}));

export function openLightbox(items: LightboxItem[], index = 0) {
  useLightboxStore.getState().openGallery(items, index);
}

export function openLightboxFromContainer(
  container: HTMLElement,
  clicked: HTMLImageElement,
) {
  const nodes = Array.from(container.querySelectorAll<HTMLImageElement>('img')).filter(
    (img) => Boolean(img.currentSrc || img.getAttribute('src')),
  );
  if (nodes.length === 0) return;
  const idx = nodes.indexOf(clicked);
  const items: LightboxItem[] = nodes.map((img) => ({
    src: img.currentSrc || img.src,
    alt: img.alt || undefined,
    sourceEl: img,
  }));
  openLightbox(items, idx >= 0 ? idx : 0);
}
