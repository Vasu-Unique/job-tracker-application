import { create } from 'zustand';

/** Which overlay is open. `props` are handed to it as they are. */
export const useUiStore = create((set) => ({
  overlay: null,
  openOverlay: (type, props = {}) => set({ overlay: { type, props, key: Date.now() } }),
  closeOverlay: () => set({ overlay: null }),
}));

export const openOverlay = (type, props) => useUiStore.getState().openOverlay(type, props);
export const closeOverlay = () => useUiStore.getState().closeOverlay();
