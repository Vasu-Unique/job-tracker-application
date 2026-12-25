import { toast } from 'sonner';
import { takeSnapshot, useJobStore } from '@/store/useJobStore';
import { openOverlay } from '@/store/useUiStore';

function replaceWorkspace(action, message) {
  const snapshot = takeSnapshot();
  action();
  toast(message, { duration: 10000, action: { label: 'Undo', onClick: () => useJobStore.getState().restore(snapshot) } });
}

export const confirmClearSample = () => openOverlay('confirm', {
  title: 'Start with your own data?',
  description: 'This clears the sample workspace, with anything you added to it, so you begin with an empty one.',
  confirmLabel: 'Clear and start',
  danger: false,
  onConfirm: () => replaceWorkspace(() => useJobStore.getState().clearAll(), 'Your workspace is ready'),
});

export const confirmClearAll = () => openOverlay('confirm', {
  title: 'Delete all data?',
  description: 'Every application, company, contact, activity, task and interview is removed from this browser. Export a copy first if you might need it.',
  confirmLabel: 'Delete everything',
  onConfirm: () => replaceWorkspace(() => useJobStore.getState().clearAll(), 'All data deleted'),
});

export const confirmLoadSample = () => openOverlay('confirm', {
  title: 'Load sample data?',
  description: 'The sample workspace replaces everything you have now. Export a copy first if you might need it.',
  confirmLabel: 'Replace with sample data',
  onConfirm: () => replaceWorkspace(() => useJobStore.getState().loadSample(), 'Sample data loaded'),
});

export const applyImport = (result, mode) =>
  replaceWorkspace(() => useJobStore.getState().importData(result, mode), 'Import finished');
