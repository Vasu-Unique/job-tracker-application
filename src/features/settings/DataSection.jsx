import { Download, FileSpreadsheet, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Textarea } from '@/components/ui/Input';
import { Modal, OverlayHeader } from '@/components/ui/Overlay';
import { STATUS } from '@/data/constants';
import { useApplicationRows } from '@/features/useOptions';
import { buildExport, downloadFile, parseImport, toCsv } from '@/services/storageService';
import { useJobStore } from '@/store/useJobStore';
import { todayKey } from '@/utils/dates';
import { plural } from '@/utils/text';
import { applyImport, confirmClearAll, confirmLoadSample } from './workspaceActions';

const CSV_COLUMNS = [
  ['Company', (r) => r.companyName], ['Job title', (r) => r.title], ['Status', (r) => STATUS[r.status].label],
  ['Applied', (r) => r.dateApplied], ['Location', (r) => r.location], ['Work mode', (r) => r.workMode],
  ['Source', (r) => r.source], ['Link', (r) => r.url], ['Next follow-up', (r) => r.followUp?.dueDate],
  ['Recruiter', (r) => r.contact?.name], ['Salary in the posting', (r) => r.postedSalary], ['Salary expectation', (r) => r.salaryExpectation],
].map(([label, value]) => ({ label, value }));

/** Shown when the browser will not save a file, so the export can still be copied out. */
function CopyExport({ text, filename, onClose }) {
  return (
    <Modal onClose={onClose}>
      <OverlayHeader icon={Download} title="Copy your export" description={`This window can't save files. Copy the text and save it as ${filename}.`} />
      <div className="px-5 py-4 sm:px-7">
        <Textarea readOnly rows={10} value={text} aria-label="Export contents" onFocus={(e) => e.target.select()} className="font-mono text-xs!" />
      </div>
      <footer className="flex justify-end gap-2.5 border-t border-line px-5 py-4 sm:px-7">
        <Button onClick={onClose}>Close</Button>
        <Button variant="primary" onClick={() => navigator.clipboard.writeText(text).then(() => toast('Copied'), () => toast.error('Copy failed. Select the text and copy it yourself.'))}>Copy</Button>
      </footer>
    </Modal>
  );
}

function ImportReview({ result, filename, onClose }) {
  const rows = [['Applications', 'applications'], ['Companies', 'companies'], ['Contacts', 'contacts'], ['Activities', 'activities'], ['Tasks', 'tasks'], ['Interviews', 'interviews']];
  const run = (mode) => { applyImport(result, mode); onClose(); };
  return (
    <Modal onClose={onClose}>
      <OverlayHeader icon={Upload} title="Import data" description={filename} />
      <div className="overflow-y-auto px-5 py-4 sm:px-7">
        <dl className="grid grid-cols-3 gap-3">
          {rows.map(([label, key]) => (
            <div key={key} className="rounded-control border border-line p-3">
              <dd className="text-section font-semibold tabular-nums">{result.counts[key]}</dd>
              <dt className="text-label text-ink-muted">{label}</dt>
            </div>
          ))}
        </dl>
        {result.skipped > 0 && <p className="mt-3 rounded-control bg-amber-soft px-3 py-2 text-amber">{plural(result.skipped, 'record')} couldn't be read and will be left out.</p>}
        <p className="mt-3 text-ink-soft"><strong className="font-semibold">Merge</strong> adds these to what you have and updates matching records. <strong className="font-semibold">Replace</strong> removes what you have first.</p>
      </div>
      <footer className="flex flex-wrap justify-end gap-2.5 border-t border-line px-5 py-4 sm:px-7">
        <Button onClick={onClose}>Cancel</Button>
        <Button onClick={() => run('replace')}>Replace</Button>
        <Button variant="primary" onClick={() => run('merge')}>Merge</Button>
      </footer>
    </Modal>
  );
}

export function DataSection() {
  const rows = useApplicationRows();
  const input = useRef(null);
  const [error, setError] = useState('');
  const [review, setReview] = useState(null);
  const [copy, setCopy] = useState(null);

  async function save(filename, text, type) {
    if (await downloadFile(filename, text, type)) toast('Export ready', { description: filename });
    else setCopy({ filename, text });
  }

  async function read(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    if (file.size > 10_000_000) return setError('That file is too large to be a Trackly export.');
    const result = parseImport(await file.text());
    if (!result.ok) return setError(result.message);
    return setReview({ result, filename: file.name });
  }

  return (
    <Card>
      <CardHeader title="Your data" description="Everything is stored in this browser only. Export a copy now and then as a backup." />
      <div className="divide-y divide-line px-5 pb-2">
        {[
          { title: 'Back up everything', text: 'A file you can import again later.', button: <Button onClick={() => save(`trackly-backup-${todayKey()}.json`, JSON.stringify(buildExport(useJobStore.getState()), null, 2), 'application/json')}><Download />Export data</Button> },
          { title: 'Applications as a spreadsheet', text: 'A CSV for Excel or Google Sheets.', button: <Button onClick={() => save(`trackly-applications-${todayKey()}.csv`, toCsv(CSV_COLUMNS, rows), 'text/csv')}><FileSpreadsheet />Export CSV</Button> },
          { title: 'Restore from a backup', text: 'You can review the file before anything changes.', button: <Button onClick={() => input.current.click()}><Upload />Import data</Button> },
          { title: 'Sample data', text: 'Explore with a filled-in example workspace.', button: <Button onClick={confirmLoadSample}>Load sample data</Button> },
          { title: 'Delete all data', text: 'Start again with an empty workspace.', button: <Button className="text-red" onClick={confirmClearAll}>Delete all data</Button> },
        ].map(({ title, text, button }) => (
          <div key={title} className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div><p className="font-semibold">{title}</p><p className="text-label text-ink-muted">{text}</p></div>
            {button}
          </div>
        ))}
      </div>
      <input ref={input} type="file" accept=".json,application/json" onChange={read} aria-label="Choose a Trackly export file" className="sr-only" tabIndex={-1} />
      {error && <p role="alert" className="mx-5 mb-5 rounded-control bg-red-soft px-3 py-2 text-red">{error}</p>}
      {review && <ImportReview {...review} onClose={() => setReview(null)} />}
      {copy && <CopyExport {...copy} onClose={() => setCopy(null)} />}
    </Card>
  );
}
