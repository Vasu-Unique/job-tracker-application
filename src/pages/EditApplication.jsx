import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import { ApplicationForm, BLANK_APPLICATION } from '@/features/applications/ApplicationForm';
import { useJobStore } from '@/store/useJobStore';
import NotFound from './NotFound';

export default function EditApplication() {
  const { id } = useParams();
  const navigate = useNavigate();
  const application = useJobStore((s) => s.applications.find((a) => a.id === id));
  const companyName = useJobStore((s) => s.companies.find((c) => c.id === application?.companyId)?.name ?? '');
  if (!application) return <NotFound what="application" />;
  const back = () => navigate(`/applications/${id}`);

  const defaults = Object.fromEntries(Object.entries(BLANK_APPLICATION).map(([key, blank]) => [key, application[key] ?? blank]));

  return (
    <>
      <PageHeader title="Edit application" description={`${application.title} at ${companyName}`} />
      <ApplicationForm
        applicationId={id}
        defaultValues={{ ...defaults, companyName }}
        submitLabel="Save changes"
        onSubmit={(values) => {
          useJobStore.getState().updateApplication(id, values);
          toast('Changes saved');
          back();
        }}
        onCancel={back}
      />
    </>
  );
}
