import {
  addDays, differenceInCalendarDays, format, isValid, parseISO, startOfWeek, subWeeks,
} from 'date-fns';

/**
 * Calendar dates are stored as local 'YYYY-MM-DD' strings, timestamps as ISO strings.
 * parseISO reads a date-only string as local time, so days never shift by time zone.
 */
export const toDateKey = (date) => format(date, 'yyyy-MM-dd');
export const todayKey = () => toDateKey(new Date());
export const shiftDays = (key, days) => toDateKey(addDays(parseISO(key), days));
export const daysFromToday = (key) => differenceInCalendarDays(parseISO(key), new Date());

const safeFormat = (value, pattern) => {
  if (!value) return '';
  const date = parseISO(value);
  return isValid(date) ? format(date, pattern) : '';
};

export const formatDate = (value) =>
  safeFormat(value, value?.slice(0, 4) === todayKey().slice(0, 4) ? 'd MMM' : 'd MMM yyyy');
export const formatLongDate = (value) => safeFormat(value, 'EEEE, d MMMM yyyy');
export const formatTime = (time) => (time ? safeFormat(`2000-01-01T${time}`, 'h:mm a') : '');

export const relativeDay = (key) => {
  const days = daysFromToday(key);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days === -1) return 'Yesterday';
  if (days < 0 && days > -8) return `${-days} days ago`;
  if (days > 0 && days < 8) return `In ${days} days`;
  return formatDate(key);
};

export const weekKeyOf = (key) => toDateKey(startOfWeek(parseISO(key), { weekStartsOn: 1 }));

/** Mondays of the last `count` weeks, oldest first. */
export const recentWeeks = (count, now = new Date()) =>
  Array.from({ length: count }, (_, i) =>
    toDateKey(startOfWeek(subWeeks(now, count - 1 - i), { weekStartsOn: 1 })));
