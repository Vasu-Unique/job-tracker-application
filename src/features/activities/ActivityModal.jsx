import { Activity, Briefcase, Building2, User } from 'lucide-react';
import { useFormContext } from 'react-hook-form';
import { toast } from 'sonner';
import { FormModal } from '@/components/forms/FormModal';
import { SelectField, TextField, TextareaField } from '@/components/forms/fields';
import { activitySchema } from '@/components/forms/schemas';
import { ACTIVITY_TYPES } from '@/data/constants';
import { useApplicationOptions, useCompanyOptions, useContactOptions } from '@/features/useOptions';
import { useJobStore } from '@/store/useJobStore';
import { formatDate, todayKey } from '@/utils/dates';

function LinkFields() {
  const { setValue, getValues } = useFormContext();
  // Choosing an application fills in its company and recruiter.
  const onApplication = (id) => {
    const application = useJobStore.getState().applications.find((a) => a.id === id);
    if (!application) return;
    setValue('companyId', application.companyId);
    setValue('contactId', application.contactId || getValues('contactId'));
  };
  return (
    <>
      <SelectField name="applicationId" label="Related application" icon={Briefcase} options={useApplicationOptions()} emptyLabel="None" onPick={onApplication} />
      <SelectField name="companyId" label="Company" className="half" icon={Building2} options={useCompanyOptions()} emptyLabel="None" />
      <SelectField name="contactId" label="Contact" className="half" icon={User} options={useContactOptions()} emptyLabel="None" />
    </>
  );
}

export function ActivityModal({ activity, defaults, onClose }) {
  const { addActivity, update } = useJobStore.getState();
  const onSubmit = (values) => {
    if (activity) {
      const { nextActionDate: _, ...patch } = values;
      update('activities', activity.id, patch);
      toast('Activity updated');
      return;
    }
    const { task } = addActivity(values);
    toast('Activity added', { description: task ? `Follow-up set for ${formatDate(task.dueDate)}.` : undefined });
  };
  return (
    <FormModal
      icon={Activity}
      title={activity ? 'Edit activity' : 'Add activity'}
      description="Keep a record of an email, message, call or submission."
      schema={activitySchema}
      defaultValues={{
        type: 'email', subject: '', date: todayKey(), applicationId: '', companyId: '', contactId: '', notes: '', nextAction: '',
        nextActionDate: '', ...defaults, ...activity,
      }}
      submitLabel={activity ? 'Save changes' : 'Add activity'}
      onSubmit={onSubmit}
      onClose={onClose}
    >
      <SelectField name="type" label="Type" className="half" options={ACTIVITY_TYPES} />
      <TextField name="date" label="Date" className="half" type="date" max={todayKey()} required />
      <TextField name="subject" label="Subject" required placeholder="Portfolio sent to hiring manager" />
      <LinkFields />
      <TextareaField name="notes" label="Notes" rows={3} />
      <TextField name="nextAction" label="Next action" className={activity ? undefined : 'half'} placeholder="Follow up" />
      {!activity && <TextField name="nextActionDate" label="Do it by" className="half" type="date" hint="Adds a follow-up to your tasks." />}
    </FormModal>
  );
}
