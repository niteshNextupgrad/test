import { create } from "zustand";

const useCartStore = create((set) => ({
  count: 0,
  setCount: (count) => set({ count: Math.max(0, Number(count) || 0) }),
  clearCount: () => set({ count: 0 }),
}));

export const dispatchCartUpdated = () => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event("mystore:cart-updated"));
};

export default useCartStore;
