import { Dialog } from 'radix-ui';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { storageHealth } from '@/services/storageService';
import { openOverlay } from '@/store/useUiStore';
import { Header } from './Header';
import { OverlayHost } from './OverlayHost';
import { Sidebar } from './Sidebar';

export function MainLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const main = useRef(null);
  const saveFailed = useSyncExternalStore(storageHealth.subscribe, storageHealth.hasFailed);

  useEffect(() => {
    main.current?.scrollTo(0, 0);
  }, [pathname]);

  useEffect(() => {
    const onKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k' && !document.querySelector('[role=dialog]')) {
        event.preventDefault();
        openOverlay('search');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="flex h-dvh">
      <a href="#main" onClick={(e) => { e.preventDefault(); main.current?.focus(); }} className="sr-only z-60 rounded-control bg-surface p-3 focus:not-sr-only focus:fixed focus:top-3 focus:left-3">Skip to content</a>
      <aside className="hidden w-62 shrink-0 lg:block"><Sidebar /></aside>
      <Dialog.Root open={menuOpen} onOpenChange={setMenuOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 animate-fade bg-ink/45 lg:hidden" />
          <Dialog.Content aria-describedby={undefined} className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] animate-from-left rounded-r-overlay bg-canvas focus:outline-none lg:hidden">
            <Dialog.Title className="sr-only">Menu</Dialog.Title>
            <Sidebar onNavigate={() => setMenuOpen(false)} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden bg-surface lg:my-3 lg:mr-3 lg:rounded-overlay lg:border lg:border-line lg:shadow-control">
        <Header onOpenMenu={() => setMenuOpen(true)} />
        {saveFailed && (
          <p role="alert" className="border-b border-line bg-red-soft px-4 py-2.5 text-red sm:px-8">
            Your browser isn't saving changes, so they'll be lost when you close this tab. <Link to="/settings" className="font-semibold underline">Export your data</Link> to keep a copy.
          </p>
        )}
        <main ref={main} id="main" tabIndex={-1} className="flex-1 overflow-y-auto px-4 py-6 focus:outline-none sm:px-8 sm:py-8">
          <div className="mx-auto max-w-[1240px]">
            <ErrorBoundary resetKey={pathname}><Outlet /></ErrorBoundary>
          </div>
        </main>
      </div>
      <OverlayHost />
    </div>
  );
}
