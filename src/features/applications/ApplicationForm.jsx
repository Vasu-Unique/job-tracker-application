import { zodResolver } from '@hookform/resolvers/zod';
import { Briefcase, Link2, Mail, MapPin, Phone, Send, TriangleAlert, User } from 'lucide-react';
import { useMemo, useState } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { useShallow } from 'zustand/react/shallow';
import { MissingFieldsContext, SelectField, TextField, TextareaField } from '@/components/forms/fields';
import { applicationSchema } from '@/components/forms/schemas';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EMPLOYMENT_TYPES, SOURCES, STATUS, STATUSES, WORK_MODES } from '@/data/constants';
import { useContactOptions } from '@/features/useOptions';
import { findDuplicate } from '@/services/applicationService';
import { useJobStore } from '@/store/useJobStore';
import { todayKey } from '@/utils/dates';
import { CompanyField } from './CompanyField';
import { SkillsField } from './SkillsField';

export const BLANK_APPLICATION = {
  title: '', companyName: '', companyWebsite: '', companyIndustry: '', postedSalary: '', description: '', employmentType: '', experience: '', skills: [], city: '', state: '',
  country: '', workMode: '', venue: '', contactId: '', recruiterName: '', recruiterDesignation: '', recruiterEmail: '',
  recruiterPhone: '', recruiterLinkedin: '', url: '', source: '', dateApplied: '', salaryExpectation: '',
  status: 'applied', followUpDate: '',
};

function Section({ icon: Icon, title, children }) {
  return (
    <Card as="fieldset" className="p-5 sm:p-6">
      <legend className="float-left mb-5 flex w-full items-center gap-3 text-section font-semibold">
        <span className="flex size-9 items-center justify-center rounded-control bg-primary-soft text-primary"><Icon aria-hidden className="size-4.5" /></span>
        {title}
      </legend>
      <div className="clear-both grid gap-x-4 gap-y-5 sm:grid-cols-2">{children}</div>
    </Card>
  );
}

/** Warns while typing. It never blocks saving, because applying twice can be intentional. */
function DuplicateWarning({ excludeId }) {
  const [url, title, companyName] = useWatch({ name: ['url', 'title', 'companyName'] });
  const data = useJobStore(useShallow((s) => ({ applications: s.applications, companies: s.companies, jobSources: s.jobSources })));
  const duplicate = findDuplicate(data, { url, title, companyName, excludeId });
  if (!duplicate) return null;
  const { application, reason } = duplicate;
  return (
    <div role="status" className="flex gap-3 rounded-card bg-amber-soft p-4 text-amber">
      <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
      <p>
        <span className="font-semibold">{reason === 'url' ? 'You already track this link.' : 'You already track this role at this company.'}</span>{' '}
        <Link to={`/applications/${application.id}`} className="underline underline-offset-4">Open {application.title}</Link>
        {`, currently ${STATUS[application.status].label}. You can still save a second one.`}
      </p>
    </div>
  );
}

/** Used for the extraction preview, manual entry and editing. */
export function ApplicationForm({ defaultValues, missing, aside, applicationId, submitLabel, onSubmit, onCancel }) {
  const isNew = !applicationId;
  const form = useForm({ resolver: zodResolver(applicationSchema), defaultValues });
  const missingFields = useMemo(() => new Set(missing), [missing]);
  const contacts = useContactOptions();
  const [failed, setFailed] = useState(false);

  // A new "Interested" entry has not been applied to yet; any other status needs a date.
  const onStatus = (status) => {
    if (status === 'interested') isNew && form.setValue('dateApplied', '');
    else if (!form.getValues('dateApplied')) form.setValue('dateApplied', todayKey());
  };

  return (
    <FormProvider {...form}>
      <MissingFieldsContext value={missingFields}>
        <form noValidate onSubmit={form.handleSubmit(onSubmit, () => setFailed(true))} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <div className="min-w-0 space-y-5">
            <DuplicateWarning excludeId={applicationId} />
            <Section icon={Briefcase} title="Job information">
              <TextField name="title" label="Job title" required />
              <CompanyField label="Company name" required />
              <SelectField name="employmentType" label="Employment type" options={EMPLOYMENT_TYPES} emptyLabel="Not specified" />
              <TextField name="experience" label="Experience" placeholder="3-5 years" />
              <TextField name="postedSalary" label="Salary in the posting" className={isNew ? undefined : 'sm:col-span-2'} />
              {isNew && <TextField name="companyIndustry" label="Company industry" />}
              {isNew && <TextField name="companyWebsite" label="Company website" icon={Link2} inputMode="url" className="sm:col-span-2" />}
              <SkillsField label="Required skills" className="sm:col-span-2" />
              <TextareaField name="description" label="Job description" rows={8} className="sm:col-span-2" />
            </Section>
            <Section icon={MapPin} title="Location">
              <TextField name="city" label="City" />
              <TextField name="state" label="State" />
              <TextField name="country" label="Country" />
              <SelectField name="workMode" label="Work mode" options={WORK_MODES} emptyLabel="Not specified" />
              <TextField name="venue" label="Office location or venue" className="sm:col-span-2" />
            </Section>
            <Section icon={User} title="Recruiter">
              {isNew ? (
                <>
                  <TextField name="recruiterName" label="Name" autoComplete="off" />
                  <TextField name="recruiterDesignation" label="Designation" />
                  <TextField name="recruiterEmail" label="Email address" type="email" icon={Mail} autoComplete="off" />
                  <TextField name="recruiterPhone" label="Phone number" type="tel" icon={Phone} autoComplete="off" />
                  <TextField name="recruiterLinkedin" label="LinkedIn profile" icon={Link2} inputMode="url" className="sm:col-span-2" />
                </>
              ) : (
                <SelectField name="contactId" label="Contact" options={contacts} emptyLabel="No contact" icon={User} className="sm:col-span-2" hint="Edit a person's details on the Contacts page." />
              )}
            </Section>
            <Section icon={Send} title="Application">
              <TextField name="url" label="Job posting link" icon={Link2} inputMode="url" className="sm:col-span-2" />
              <SelectField name="status" label="Current status" options={STATUSES} onPick={onStatus} />
              <SelectField name="source" label="Application source" options={SOURCES} emptyLabel="Not specified" />
              <TextField name="dateApplied" label="Date applied" type="date" max={todayKey()} />
              <TextField name="salaryExpectation" label="Your salary expectation" placeholder="₹25 LPA" />
              {isNew && <TextField name="followUpDate" label="Next follow-up date" type="date" min={todayKey()} hint="Adds a follow-up to your tasks." />}
            </Section>
          </div>

          <div className="space-y-4 max-lg:order-first lg:sticky lg:top-0">
            {aside}
            <Card className="space-y-2.5 p-4 max-lg:hidden">
              {failed && !form.formState.isValid && <p role="alert" className="text-label text-red">Some fields need attention before this can be saved.</p>}
              <Button type="submit" variant="primary" className="w-full">{submitLabel}</Button>
              <Button className="w-full" onClick={onCancel}>Cancel</Button>
            </Card>
          </div>
          <div className="sticky -bottom-6 -mx-4 flex gap-2.5 border-t border-line bg-surface p-4 sm:-bottom-8 sm:-mx-8 sm:px-8 lg:hidden">
            <Button className="flex-1" onClick={onCancel}>Cancel</Button>
            <Button type="submit" variant="primary" className="flex-1">{submitLabel}</Button>
          </div>
        </form>
      </MissingFieldsContext>
    </FormProvider>
  );
}
