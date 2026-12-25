import { X } from 'lucide-react';
import { Dialog } from 'radix-ui';
import { cn } from '@/utils/cn';

const Backdrop = () => <Dialog.Overlay className="fixed inset-0 z-50 animate-fade bg-ink/45 backdrop-blur-[3px]" />;

const CloseButton = () => (
  <Dialog.Close
    aria-label="Close"
    className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface/80 text-ink-soft shadow-control transition-colors hover:bg-surface hover:text-ink"
  >
    <X className="size-4" />
  </Dialog.Close>
);

export function OverlayHeader({ icon: Icon, media, title, description, children }) {
  return (
    <header className="bg-wash shrink-0 px-5 pt-5 pb-4 sm:px-7 sm:pt-6">
      <div className="flex items-start gap-4">
        {media ?? (Icon && (
          <span className="flex size-11 shrink-0 items-center justify-center rounded-control border border-primary/20 bg-surface/80 text-primary shadow-control">
            <Icon aria-hidden className="size-5" />
          </span>
        ))}
        <div className="min-w-0 flex-1 self-center">
          <Dialog.Title className="text-section font-semibold break-words">{title}</Dialog.Title>
          {description
            ? <Dialog.Description className="mt-0.5 text-label text-ink-soft">{description}</Dialog.Description>
            : <Dialog.Description className="sr-only">{title}</Dialog.Description>}
        </div>
        <CloseButton />
      </div>
      {children}
    </header>
  );
}

const frame = 'fixed z-50 flex flex-col overflow-hidden bg-surface shadow-overlay ring-[6px] ring-white/35 focus:outline-none';

/** Centred dialog on larger screens, bottom sheet on phones. */
export function Modal({ onClose, className, children }) {
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Backdrop />
        <Dialog.Content
          className={cn(
            frame,
            'inset-x-0 bottom-0 max-h-[92dvh] animate-rise rounded-t-overlay sm:inset-auto sm:top-1/2 sm:left-1/2 sm:max-h-[88dvh] sm:w-[calc(100vw-3rem)] sm:max-w-[560px] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-overlay',
            className,
          )}
        >
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Right-hand panel for looking at a record without leaving the page. */
export function Drawer({ onClose, children }) {
  return (
    <Dialog.Root open onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Backdrop />
        <Dialog.Content className={cn(frame, 'inset-x-0 top-10 bottom-0 animate-from-right rounded-t-overlay sm:inset-y-3 sm:right-3 sm:left-auto sm:w-[calc(100vw-1.5rem)] sm:max-w-[560px] sm:rounded-overlay')}>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
