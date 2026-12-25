import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Modal, OverlayHeader } from '@/components/ui/Overlay';

export function ConfirmModal({ title, description, confirmLabel, danger = true, onConfirm, onClose }) {
  return (
    <Modal onClose={onClose} className="sm:max-w-[440px]">
      <OverlayHeader icon={AlertTriangle} title={title} description={description} />
      <footer className="flex justify-end gap-2.5 px-5 pt-2 pb-5 sm:px-7">
        <Button onClick={onClose}>{onConfirm ? 'Cancel' : 'Close'}</Button>
        {onConfirm && (
          <Button variant={danger ? 'danger' : 'primary'} onClick={() => { onClose(); onConfirm(); }}>{confirmLabel}</Button>
        )}
      </footer>
    </Modal>
  );
}
