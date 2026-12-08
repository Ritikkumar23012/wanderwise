import { create } from 'zustand';
import type { ToastMessage, ToastTone } from '@/types';
import { uid } from '@/utils/id';

interface ToastState {
  toasts: ToastMessage[];
  push: (input: { title: string; message?: string; tone?: ToastTone }) => string;
  dismiss: (id: string) => void;
  clear: () => void;
}

export const useToastStore = create<ToastState>((set) => ({
  toasts: [],
  push: ({ title, message, tone = 'success' }) => {
    const id = uid('toast');
    set((state) => ({
      toasts: [...state.toasts.slice(-2), { id, title, message, tone }],
    }));
    return id;
  },
  dismiss: (id) =>
    set((state) => ({ toasts: state.toasts.filter((toast) => toast.id !== id) })),
  clear: () => set({ toasts: [] }),
}));
