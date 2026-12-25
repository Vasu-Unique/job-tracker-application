import { ArrowLeft } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/Button';
import { STATUSES, optionOf } from '@/data/constants';
import { ApplicationForm, BLANK_APPLICATION } from '@/features/applications/ApplicationForm';
import { readCapture } from '@/features/job-extraction/capture';
import { LinkStep } from '@/features/job-extraction/LinkStep';
import { EXTRACTED_FIELDS, PreviewSummary } from '@/features/job-extraction/PreviewSummary';
import { extractFromCapture } from '@/services/extractionService';
import { useJobStore } from '@/store/useJobStore';
import { shiftDays, todayKey } from '@/utils/dates';

export default function AddApplication({ startStatus }) {
  const navigate = useNavigate();
  const followUpDays = useJobStore((s) => s.settings.followUpDays);
  const { hash, pathname, search } = useLocation();
  const [step, setStep] = useState(() => {
    const page = readCapture(hash);
    return page ? { phase: 'form', result: extractFromCapture(page) } : { phase: 'link' };
  });
  // Once read, the capture leaves the address bar and the browser history.
  useEffect(() => {
    if (hash.startsWith('#capture=')) navigate(pathname + search, { replace: true });
  }, [hash, pathname, search, navigate]);
  const status = optionOf(STATUSES, startStatus) ? startStatus : 'applied';

  const missing = useMemo(
    () => (step.result ? Object.keys(EXTRACTED_FIELDS).filter((key) => !step.result.fields[key]?.length) : []),
    [step.result],
  );

  const save = (values) => {
    const application = useJobStore.getState().createApplication(values);
    toast('Application saved', { description: `${values.title} at ${values.companyName}` });
    navigate(`/applications/${application.id}`, { replace: true });
  };

  if (step.phase === 'link') {
    return <LinkStep onResult={(result) => setStep({ phase: 'form', result })} onManual={() => setStep({ phase: 'form' })} />;
  }

  const applied = status !== 'interested';
  const defaults = {
    ...BLANK_APPLICATION,
    status,
    dateApplied: applied ? todayKey() : '',
    followUpDate: applied ? shiftDays(todayKey(), followUpDays) : '',
    ...step.result?.fields,
  };

  return (
    <>
      <Button variant="link" className="mb-3" onClick={() => setStep({ phase: 'link' })}><ArrowLeft />Use a different link</Button>
      <PageHeader
        title={step.result ? 'Check the details' : 'Enter the details'}
        description={step.result ? 'Edit anything, then confirm to create the application.' : 'Only the job title and company are required.'}
      />
      <ApplicationForm
        defaultValues={defaults}
        missing={missing}
        aside={step.result && <PreviewSummary result={step.result} missing={missing} />}
        submitLabel="Confirm and save"
        onSubmit={save}
        onCancel={() => navigate('/applications')}
      />
    </>
  );
}
