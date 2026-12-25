import { zodResolver } from '@hookform/resolvers/zod';
import { Mail } from 'lucide-react';
import { FormProvider, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import { TextField } from '@/components/forms/fields';
import { settingsSchema } from '@/components/forms/schemas';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { DataSection } from '@/features/settings/DataSection';
import { useJobStore } from '@/store/useJobStore';

function Preferences() {
  const settings = useJobStore((s) => s.settings);
  const form = useForm({ resolver: zodResolver(settingsSchema), values: settings });
  const save = (values) => {
    useJobStore.getState().updateSettings(values);
    toast('Settings saved');
  };
  return (
    <Card>
      <CardHeader title="Profile and preferences" />
      <FormProvider {...form}>
        <form noValidate onSubmit={form.handleSubmit(save)} className="grid gap-x-4 gap-y-5 p-5 sm:grid-cols-2">
          <TextField name="name" label="Your name" autoComplete="name" />
          <TextField name="targetRole" label="Target role" placeholder="Product Designer" />
          <TextField name="weeklyGoal" label="Applications per week" type="number" min={1} max={100} hint="Your goal, shown on the weekly chart." />
          <TextField name="followUpDays" label="Follow up after (days)" type="number" min={1} max={60} hint="Suggested date on new applications." />
          <div className="sm:col-span-2"><Button type="submit" variant="primary" disabled={!form.formState.isDirty}>Save changes</Button></div>
        </form>
      </FormProvider>
    </Card>
  );
}

const INTEGRATIONS = [
  { icon: Mail, title: 'Email sync', text: 'Record recruiter emails automatically. Activities are added by hand for now.' },
];

export default function Settings() {
  return (
    <>
      <PageHeader title="Settings" description="Your preferences and your data." />
      <div className="max-w-3xl space-y-5">
        <Preferences />
        <DataSection />
        <Card>
          <CardHeader title="Integrations" description="Planned for a later phase. Nothing is connected." />
          <ul className="divide-y divide-line px-5 pb-2">
            {INTEGRATIONS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex items-center gap-4 py-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-control bg-hover text-ink-muted"><Icon aria-hidden className="size-4.5" /></span>
                <div className="flex-1"><p className="font-semibold">{title}</p><p className="text-label text-ink-muted">{text}</p></div>
                <Badge>Later</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
