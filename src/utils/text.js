export const normalise = (value) => (value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
export const plural = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;
export const titleCase = (value) =>
  value.split(/[\s-]+/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
export const initials = (name) =>
  (name ?? '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
export const locationOf = ({ city, state, country }) =>
  [city, state, country].filter(Boolean).join(', ');
