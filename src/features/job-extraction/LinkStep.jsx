import { ArrowRight, ClipboardPaste, Link2, LoaderCircle, PenLine, TriangleAlert } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input, Textarea } from '@/components/ui/Input';
import { findDuplicate } from '@/services/applicationService';
import { extractFromText, extractFromUrl } from '@/services/extractionService';
import { useJobStore } from '@/store/useJobStore';
import { parseUrl } from '@/utils/urls';
import { CaptureGuide } from './CaptureGuide';
import { SAMPLE_LINKS } from './samplePages';

// The hosted preview has no link reader and can't receive captures from other tabs.
const canCapture = import.meta.env.VITE_ROUTER !== 'memory';

/** Step one: paste a link. Leads to the editable preview through onResult(result). */
export function LinkStep({ onResult, onManual }) {
  const [url, setUrl] = useState('');
  const [state, setState] = useState({ phase: 'idle' });
  const [pasting, setPasting] = useState(false);
  const [text, setText] = useState('');
  const request = useRef(0);
  const pasteRef = useRef(null);
  const loading = state.phase === 'loading';

  // Leaving the page must not deliver a late result.
  useEffect(() => () => { request.current = -1; }, []);

  async function fetchDetails(link, { ignoreDuplicate } = {}) {
    if (!ignoreDuplicate) {
      const duplicate = findDuplicate(useJobStore.getState(), { url: link });
      if (duplicate) return setState({ phase: 'duplicate', application: duplicate.application, link });
    }
    const id = ++request.current;
    setState({ phase: 'loading' });
    const result = await extractFromUrl(link);
    if (id !== request.current) return undefined;
    if (result.outcome === 'invalid') return setState({ phase: 'invalid', message: result.message });
    if (result.outcome === 'blocked') return setState({ phase: 'blocked', result });
    return onResult(result);
  }

  const openPaste = () => {
    setPasting(true);
    requestAnimationFrame(() => pasteRef.current?.focus());
  };

  return (
    <div className="mx-auto max-w-3xl">
      <Card className="overflow-hidden">
        <div className="bg-wash px-5 pt-8 pb-6 sm:px-10 sm:pt-12">
          <h1 className="text-page font-semibold">Add a new application</h1>
          <p className="mt-1.5 max-w-lg text-ink-soft">Paste the link and the details fill themselves in. You check them once, then save.</p>
          <form noValidate onSubmit={(e) => { e.preventDefault(); fetchDetails(url); }} className="mt-7">
            <label htmlFor="job-url" className="mb-1.5 block text-label font-medium text-ink-soft">Job posting link</label>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Input
                id="job-url"
                icon={Link2}
                inputMode="url"
                autoComplete="off"
                autoFocus
                placeholder="LinkedIn, Naukri, Indeed or a company careers page"
                value={url}
                aria-invalid={state.phase === 'invalid' || undefined}
                aria-describedby="job-url-help"
                onPaste={(e) => {
                  // A pasted link is read straight away.
                  const pasted = e.clipboardData.getData('text').trim();
                  if (url || !parseUrl(pasted) || !/^https?:/i.test(pasted)) return;
                  e.preventDefault();
                  setUrl(pasted);
                  fetchDetails(pasted);
                }}
                onChange={(e) => { setUrl(e.target.value); if (!loading) setState({ phase: 'idle' }); }}
              />
              <Button type="submit" variant="primary" className="h-11 min-w-36" disabled={loading}>
                {loading ? <><LoaderCircle className="animate-spin" />Reading link</> : <>Get details<ArrowRight /></>}
              </Button>
            </div>
            <p id="job-url-help" role={state.phase === 'invalid' ? 'alert' : undefined} className={state.phase === 'invalid' ? 'mt-2 text-label text-red' : 'mt-2 text-label text-ink-muted'}>
              {state.phase === 'invalid' ? state.message : canCapture
                ? 'Only public information is read. Anything missing is marked "Not found".'
                : 'This online preview can only read the sample links. Real links work in the app on your computer.'}
            </p>
          </form>
        </div>

        <div className="px-5 pb-6 sm:px-10 sm:pb-8">
          {state.phase === 'duplicate' && (
            <div role="alert" className="mb-6 flex gap-3 rounded-card bg-amber-soft p-4 text-amber">
              <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
              <div>
                <p className="font-semibold">You already track this link</p>
                <p className="mt-0.5">It's saved as {state.application.title}.</p>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  <Button size="sm" asChild><Link to={`/applications/${state.application.id}`}>Open application</Link></Button>
                  <Button size="sm" onClick={() => fetchDetails(state.link, { ignoreDuplicate: true })}>Add it again</Button>
                </div>
              </div>
            </div>
          )}
          {state.phase === 'blocked' && (
            <div role="alert" className="mb-6 rounded-card border border-line-strong p-4">
              <p className="font-semibold">This page can't be read</p>
              <p className="mt-0.5 text-ink-soft">
                {state.result.message}
                {['BLOCKED', 'UNREADABLE'].includes(state.result.code) && ' Open the job in your browser and use the Save to Trackly button below, or paste the description. Your link is kept.'}
              </p>
              <div className="mt-3 flex flex-wrap gap-2.5">
                <Button size="sm" variant="primary" onClick={openPaste}>Paste job description</Button>
                <Button size="sm" onClick={() => onResult(state.result)}>Enter details myself</Button>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-label text-ink-muted">Try a sample link:</span>
            {SAMPLE_LINKS.map((sample) => (
              <Button key={sample.url} size="sm" variant="soft" disabled={loading} onClick={() => { setUrl(sample.url); fetchDetails(sample.url); }}>{sample.label}</Button>
            ))}
          </div>
        </div>
      </Card>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {[
          { icon: ClipboardPaste, title: 'Paste job description', text: 'Copy the text of a posting and the details are picked out.', onClick: openPaste, expanded: pasting },
          { icon: PenLine, title: 'Enter manually', text: 'Start with an empty form.', onClick: onManual },
        ].map(({ icon: Icon, title, text: body, onClick, expanded }) => (
          <button key={title} type="button" onClick={onClick} aria-expanded={expanded} className="flex items-start gap-4 rounded-card border border-line bg-surface p-5 text-left transition-shadow hover:shadow-lift">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-hover text-ink-soft"><Icon aria-hidden className="size-4.5" /></span>
            <span><span className="block font-semibold">{title}</span><span className="mt-0.5 block text-label text-ink-muted">{body}</span></span>
          </button>
        ))}
      </div>

      {canCapture && <CaptureGuide />}

      {pasting && (
        <Card className="mt-4 p-5">
          <label htmlFor="job-text" className="mb-1.5 block text-label font-medium text-ink-soft">Job description</label>
          <Textarea id="job-text" ref={pasteRef} rows={9} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste the full text of the posting" />
          <div className="mt-3 flex justify-end">
            <Button variant="primary" disabled={!text.trim()} onClick={() => onResult(extractFromText(text, url))}>Pick out details</Button>
          </div>
        </Card>
      )}
    </div>
  );
}
