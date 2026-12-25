import { Briefcase, CircleCheckBig } from 'lucide-react';
import { toast } from 'sonner';
import { FormModal } from '@/components/forms/FormModal';
import { SelectField, TextField, TextareaField } from '@/components/forms/fields';
import { taskSchema } from '@/components/forms/schemas';
import { PRIORITIES } from '@/data/constants';
import { useApplicationOptions } from '@/features/useOptions';
import { useJobStore } from '@/store/useJobStore';
import { todayKey } from '@/utils/dates';

const KINDS = [{ value: 'follow_up', label: 'Follow-up' }, { value: 'todo', label: 'To-do' }];

export function TaskModal({ task, defaults, onClose }) {
  const { add, update } = useJobStore.getState();
  return (
    <FormModal
      icon={CircleCheckBig}
      title={task ? 'Edit task' : 'Add task'}
      description="A follow-up linked to an application becomes its next follow-up date."
      schema={taskSchema}
      defaultValues={{ title: '', dueDate: todayKey(), priority: 'medium', kind: 'follow_up', applicationId: '', notes: '', ...defaults, ...task }}
      submitLabel={task ? 'Save changes' : 'Add task'}
      onSubmit={(values) => {
        if (task) update('tasks', task.id, values);
        else add('tasks', { ...values, completed: false, completedAt: null });
        toast(task ? 'Task updated' : 'Task added');
      }}
      onClose={onClose}
    >
      <TextField name="title" label="Task" required placeholder="Follow up with the recruiter" />
      <SelectField name="kind" label="Type" className="half" options={KINDS} />
      <SelectField name="priority" label="Priority" className="half" options={PRIORITIES} />
      <TextField name="dueDate" label="Due date" className="half" type="date" />
      <SelectField name="applicationId" label="Application" className="half" icon={Briefcase} options={useApplicationOptions()} emptyLabel="None" />
      <TextareaField name="notes" label="Notes" rows={3} />
    </FormModal>
  );
}
