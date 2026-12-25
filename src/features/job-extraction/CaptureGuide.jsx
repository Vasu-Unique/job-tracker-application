import { MousePointerClick } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/Card';
import { buttonStyles } from '@/components/ui/Button';
import { captureBookmark } from './capture';

/** Setup for the bookmark that saves a job from the page the person is looking at. */
export function CaptureGuide() {
  const link = useRef(null);
  // React refuses script links on purpose. This one is our own fixed code, so it is set directly.
  useEffect(() => {
    link.current.setAttribute('href', captureBookmark(`${window.location.origin}${import.meta.env.BASE_URL}applications/new`));
  }, []);

  return (
    <Card className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-4 p-5 max-lg:hidden">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-hover text-ink-soft"><MousePointerClick aria-hidden className="size-4.5" /></span>
      <div className="min-w-0 flex-1 basis-72">
        <h2 className="font-semibold">For sites that block links, save in one click</h2>
        <p className="mt-0.5 text-label text-ink-muted">Drag this button to your bookmarks bar once. Then open any job on LinkedIn, Naukri or Indeed and click it. The details open here, ready to check.</p>
      </div>
      <a
        ref={link}
        className={buttonStyles({ className: 'cursor-grab' })}
        onClick={(event) => { event.preventDefault(); toast('Drag it to your bookmarks bar', { description: 'If the bar is hidden, press Ctrl or Cmd, Shift and B.' }); }}
      >
        Save to Trackly
      </a>
    </Card>
  );
}
