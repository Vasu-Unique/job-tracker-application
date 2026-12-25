import { Building2, Link2, Mail, Phone, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { FormModal } from '@/components/forms/FormModal';
import { SelectField, TextField, TextareaField } from '@/components/forms/fields';
import { contactSchema } from '@/components/forms/schemas';
import { useCompanyOptions } from '@/features/useOptions';
import { useJobStore } from '@/store/useJobStore';

/** `applicationId` links a newly created person to that application. */
export function ContactModal({ contact, defaults, applicationId, onClose }) {
  const { add, update } = useJobStore.getState();
  return (
    <FormModal
      icon={UserPlus}
      title={contact ? 'Edit contact' : 'Add contact'}
      description="Recruiters, hiring managers and anyone else you speak to."
      schema={contactSchema}
      defaultValues={{ name: '', designation: '', companyId: '', email: '', phone: '', linkedin: '', notes: '', ...defaults, ...contact }}
      submitLabel={contact ? 'Save changes' : 'Add contact'}
      onSubmit={(values) => {
        if (contact) update('contacts', contact.id, values);
        else {
          const created = add('contacts', values);
          if (applicationId) update('applications', applicationId, { contactId: created.id });
        }
        toast(contact ? 'Contact updated' : 'Contact added');
      }}
      onClose={onClose}
    >
      <TextField name="name" label="Name" required autoComplete="off" />
      <TextField name="designation" label="Designation" className="half" />
      <SelectField name="companyId" label="Company" className="half" icon={Building2} options={useCompanyOptions()} emptyLabel="None" />
      <TextField name="email" label="Email address" className="half" type="email" icon={Mail} autoComplete="off" />
      <TextField name="phone" label="Phone number" className="half" type="tel" icon={Phone} autoComplete="off" />
      <TextField name="linkedin" label="LinkedIn profile" icon={Link2} inputMode="url" />
      <TextareaField name="notes" label="Notes" rows={3} />
    </FormModal>
  );
}
