/** Statuses in pipeline order. `stage` is the pipeline step a status represents. */
export const STATUSES = [
  { value: 'interested', label: 'Interested', stage: 0, tone: 'neutral' },
  { value: 'applied', label: 'Applied', stage: 1, tone: 'blue' },
  { value: 'contacted', label: 'Recruiter Contacted', stage: 2, tone: 'indigo' },
  { value: 'assessment', label: 'Assessment', stage: 3, tone: 'amber' },
  { value: 'interview', label: 'Interview', stage: 4, tone: 'teal' },
  { value: 'offer', label: 'Offer', stage: 5, tone: 'green' },
  { value: 'rejected', label: 'Rejected', closed: true, tone: 'red' },
  { value: 'on_hold', label: 'On Hold', closed: true, tone: 'neutral' },
  { value: 'withdrawn', label: 'Withdrawn', closed: true, tone: 'neutral' },
];
export const STATUS = Object.fromEntries(STATUSES.map((s) => [s.value, s]));
export const PIPELINE = STATUSES.filter((s) => !s.closed);
export const CLOSED = STATUSES.filter((s) => s.closed);

const list = (...labels) => labels.map((label) => ({ value: label, label }));

export const SOURCES = list('LinkedIn', 'Naukri', 'Indeed', 'Company website', 'Referral', 'Other');
export const EMPLOYMENT_TYPES = list('Full-time', 'Part-time', 'Contract', 'Internship', 'Freelance');
export const WORK_MODES = list('Remote', 'Hybrid', 'On-site');

export const ACTIVITY_TYPES = [
  { value: 'email', label: 'Email' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'career_page', label: 'Career page' },
  { value: 'phone', label: 'Phone call' },
  { value: 'other', label: 'Other' },
];

export const PRIORITIES = [
  { value: 'high', label: 'High', tone: 'red' },
  { value: 'medium', label: 'Medium', tone: 'amber' },
  { value: 'low', label: 'Low', tone: 'neutral' },
];

export const INTERVIEW_ROUNDS = list(
  'HR screening', 'Design assignment', 'Technical interview',
  'Portfolio presentation', 'Final discussion', 'Offer discussion',
);
export const INTERVIEW_MODES = list('Video call', 'Phone call', 'In person', 'Take-home');
export const INTERVIEW_OUTCOMES = [
  { value: 'pending', label: 'Awaiting outcome', tone: 'neutral' },
  { value: 'passed', label: 'Moved forward', tone: 'green' },
  { value: 'failed', label: 'Not selected', tone: 'red' },
  { value: 'cancelled', label: 'Cancelled', tone: 'neutral' },
];

export const COLLECTIONS = [
  'companies', 'contacts', 'applications', 'activities', 'tasks', 'interviews', 'jobSources',
];

export const optionOf = (options, value) => options.find((o) => o.value === value);
export const labelOf = (options, value) => optionOf(options, value)?.label ?? '';
