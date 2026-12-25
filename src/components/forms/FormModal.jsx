import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { FormProvider, useForm } from 'react-hook-form';
import { Button } from '@/components/ui/Button';
import { Modal, OverlayHeader } from '@/components/ui/Overlay';

/** Every create and edit dialog: header, fields, footer, validation and unsaved-change guard. */
export function FormModal({ icon, title, description, schema, defaultValues, submitLabel, onSubmit, onClose, children }) {
  const form = useForm({ resolver: zodResolver(schema), defaultValues });
  const [confirming, setConfirming] = useState(false);
  const { isDirty } = form.formState;

  const requestClose = () => (isDirty && !confirming ? setConfirming(true) : onClose());
  const submit = form.handleSubmit((values) => {
    onSubmit(values);
    onClose();
  }, () => setConfirming(false));

  return (
    <Modal onClose={requestClose}>
      <OverlayHeader icon={icon} title={title} description={description} />
      <FormProvider {...form}>
        <form noValidate onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="grid min-h-0 flex-1 content-start gap-x-4 gap-y-5 overflow-y-auto px-5 py-5 sm:grid-cols-2 sm:px-7 [&>*]:sm:col-span-2 [&>.half]:sm:col-span-1">
            {children}
          </div>
          <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2.5 border-t border-line px-5 py-4 sm:px-7">
            {confirming ? (
              <>
                <p role="alert" className="mr-auto font-medium">Discard your changes?</p>
                <Button autoFocus onClick={() => setConfirming(false)}>Keep editing</Button>
                <Button variant="danger" onClick={onClose}>Discard</Button>
              </>
            ) : (
              <>
                <Button onClick={requestClose}>Cancel</Button>
                <Button type="submit" variant="primary">{submitLabel}</Button>
              </>
            )}
          </footer>
        </form>
      </FormProvider>
    </Modal>
  );
}
