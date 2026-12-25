import { clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// Teach tailwind-merge our custom type scale so `text-label text-ink` keeps both classes.
const merge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [{ text: ['page', 'figure', 'section', 'label'] }],
      rounded: [{ rounded: ['chip', 'control', 'card', 'overlay'] }],
      shadow: [{ shadow: ['control', 'lift', 'menu', 'overlay'] }],
    },
  },
});

export const cn = (...inputs) => merge(clsx(inputs));
