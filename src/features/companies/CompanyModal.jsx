import { Building2, Link2, MapPin } from 'lucide-react';
import { toast } from 'sonner';
import { FormModal } from '@/components/forms/FormModal';
import { TextField, TextareaField } from '@/components/forms/fields';
import { companySchema } from '@/components/forms/schemas';
import { useJobStore } from '@/store/useJobStore';
import { normalise } from '@/utils/text';

export function CompanyModal({ company, onClose }) {
  const { add, update, companies } = useJobStore.getState();
  const schema = companySchema.refine(
    (v) => !companies.some((c) => c.id !== company?.id && normalise(c.name) === normalise(v.name)),
    { path: ['name'], message: 'You already have a company with this name.' },
  );
  return (
    <FormModal
      icon={Building2}
      title={company ? 'Edit company' : 'Add company'}
      description="Companies can be reused across applications."
      schema={schema}
      defaultValues={{ name: '', website: '', location: '', industry: '', notes: '', ...company }}
      submitLabel={company ? 'Save changes' : 'Add company'}
      onSubmit={(values) => {
        if (company) update('companies', company.id, values);
        else add('companies', values);
        toast(company ? 'Company updated' : 'Company added');
      }}
      onClose={onClose}
    >
      <TextField name="name" label="Company name" required />
      <TextField name="website" label="Website" icon={Link2} inputMode="url" />
      <TextField name="location" label="Location" className="half" icon={MapPin} />
      <TextField name="industry" label="Industry" className="half" />
      <TextareaField name="notes" label="Notes" />
    </FormModal>
  );
}
