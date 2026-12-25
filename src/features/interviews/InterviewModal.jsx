import { Briefcase, CalendarClock, Clock, Link2, User, Video } from 'lucide-react';
import { toast } from 'sonner';
import { FormModal } from '@/components/forms/FormModal';
import { SelectField, TextField, TextareaField } from '@/components/forms/fields';
import { interviewSchema } from '@/components/forms/schemas';
import { INTERVIEW_MODES, INTERVIEW_OUTCOMES, INTERVIEW_ROUNDS } from '@/data/constants';
import { useApplicationOptions } from '@/features/useOptions';
import { useJobStore } from '@/store/useJobStore';
import { todayKey } from '@/utils/dates';

export function InterviewModal({ interview, defaults, onClose }) {
  const { add, update } = useJobStore.getState();
  return (
    <FormModal
      icon={CalendarClock}
      title={interview ? 'Edit interview' : 'Add interview round'}
      description="An application can have as many rounds as you need."
      schema={interviewSchema}
      defaultValues={{
        applicationId: '', round: '', date: todayKey(), time: '', mode: 'Video call', interviewer: '', link: '', prepNotes: '',
        outcome: 'pending', ...defaults, ...interview,
      }}
      submitLabel={interview ? 'Save changes' : 'Add interview'}
      onSubmit={(values) => {
        if (interview) update('interviews', interview.id, values);
        else add('interviews', values);
        toast(interview ? 'Interview updated' : 'Interview added');
      }}
      onClose={onClose}
    >
      <SelectField name="applicationId" label="Application" required icon={Briefcase} options={useApplicationOptions()} placeholder="Choose an application" />
      <SelectField name="round" label="Round" required options={INTERVIEW_ROUNDS} placeholder="Choose a round" />
      <TextField name="date" label="Date" required className="half" type="date" />
      <TextField name="time" label="Time" className="half" type="time" icon={Clock} />
      <SelectField name="mode" label="Mode" className="half" icon={Video} options={INTERVIEW_MODES} />
      <TextField name="interviewer" label="Interviewer" className="half" icon={User} />
      <TextField name="link" label="Meeting link or venue" icon={Link2} />
      <TextareaField name="prepNotes" label="Preparation notes" rows={4} />
      <SelectField name="outcome" label="Outcome" options={INTERVIEW_OUTCOMES} />
    </FormModal>
  );
}
