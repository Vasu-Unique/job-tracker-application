import { toast } from 'sonner';
import { STATUS } from '@/data/constants';
import { useJobStore } from '@/store/useJobStore';
import { openOverlay } from '@/store/useUiStore';
import { formatLongDate } from '@/utils/dates';
import { plural } from '@/utils/text';

const store = () => useJobStore.getState();
const undoable = (message, undo, description) =>
  toast(message, { description, action: { label: 'Undo', onClick: undo }, duration: 7000 });

export function changeStatus(id, status) {
  const before = store().applications.find((a) => a.id === id);
  if (!before || before.status === status) return;
  store().setStatus(id, status);
  undoable(`Moved to ${STATUS[status].label}`, () => {
    const { status: old, statusHistory, dateApplied } = before;
    store().update('applications', id, { status: old, statusHistory, dateApplied });
  }, before.title);
}

export function deleteRecord(collection, id, message) {
  undoable(message, store().remove(collection, id));
}

export function confirmDeleteApplication(id, onDeleted) {
  const s = store();
  const application = s.applications.find((a) => a.id === id);
  const count = (key) => s[key].filter((r) => r.applicationId === id).length;
  const linked = [
    count('activities') && plural(count('activities'), 'activity', 'activities'),
    count('tasks') && plural(count('tasks'), 'task'),
    count('interviews') && plural(count('interviews'), 'interview'),
  ].filter(Boolean);
  openOverlay('confirm', {
    title: `Delete ${application.title}?`,
    description: linked.length
      ? `This also deletes ${new Intl.ListFormat('en').format(linked)} linked to it.`
      : 'Nothing else is linked to this application.',
    confirmLabel: 'Delete application',
    onConfirm: () => {
      onDeleted?.();
      deleteRecord('applications', id, 'Application deleted');
    },
  });
}

export function confirmDeleteCompany(id) {
  const s = store();
  const company = s.companies.find((c) => c.id === id);
  const used = s.applications.filter((a) => a.companyId === id).length;
  openOverlay('confirm', used
    ? {
      title: `${company.name} is in use`,
      description: `${plural(used, 'application')} ${used === 1 ? 'belongs' : 'belong'} to this company. Delete or move ${used === 1 ? 'it' : 'them'} first.`,
    }
    : {
      title: `Delete ${company.name}?`,
      description: 'Its contacts and activities are kept, without a company.',
      confirmLabel: 'Delete company',
      onConfirm: () => deleteRecord('companies', id, 'Company deleted'),
    });
}

export function confirmDeleteContact(id) {
  const contact = store().contacts.find((c) => c.id === id);
  openOverlay('confirm', {
    title: `Delete ${contact.name}?`,
    description: 'Applications and activities linked to this person are kept.',
    confirmLabel: 'Delete contact',
    onConfirm: () => deleteRecord('contacts', id, 'Contact deleted'),
  });
}

export function toggleTask(task) {
  store().toggleTask(task.id);
  if (!task.completed) undoable('Task completed', () => store().toggleTask(task.id), task.title);
}

export function rescheduleTask(task, dueDate) {
  store().update('tasks', task.id, { dueDate });
  undoable(`Moved to ${formatLongDate(dueDate)}`, () => store().update('tasks', task.id, { dueDate: task.dueDate }), task.title);
}
