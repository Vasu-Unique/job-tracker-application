import { z } from 'zod';
import { todayKey } from '@/utils/dates';
import { parseUrl } from '@/utils/urls';

const text = z.string().trim();
const required = (message) => text.min(1, message);
const optionalUrl = text.refine((v) => !v || parseUrl(v), 'Enter a web address, such as https://company.com.');
const optionalEmail = text.refine((v) => !v || z.email().safeParse(v).success, 'Enter an email address, such as name@company.com.');

export const applicationSchema = z.object({
  title: required('Enter the job title.'),
  companyName: required('Enter the company name.'),
  companyWebsite: optionalUrl,
  companyIndustry: text,
  description: text,
  employmentType: text,
  experience: text,
  skills: z.array(z.string()),
  city: text, state: text, country: text, workMode: text, venue: text,
  contactId: text,
  recruiterName: text, recruiterDesignation: text, recruiterEmail: optionalEmail, recruiterPhone: text, recruiterLinkedin: optionalUrl,
  url: optionalUrl,
  source: text,
  dateApplied: text.refine((v) => v <= todayKey(), "The applied date can't be in the future."),
  postedSalary: text,
  salaryExpectation: text,
  status: text,
  followUpDate: text.refine((v) => !v || v >= todayKey(), 'Choose today or a later date.'),
});

export const companySchema = z.object({
  name: required('Enter the company name.'), website: optionalUrl, location: text, industry: text, notes: text,
});

export const contactSchema = z.object({
  name: required("Enter the person's name."),
  designation: text, companyId: text, email: optionalEmail, phone: text, linkedin: optionalUrl, notes: text,
});

export const activitySchema = z.object({
  type: text,
  subject: required('Enter a short subject.'),
  date: required('Choose a date.').refine((v) => v <= todayKey(), "The activity date can't be in the future."),
  applicationId: text, companyId: text, contactId: text, notes: text, nextAction: text,
  nextActionDate: text.optional(),
}).refine((v) => !v.nextActionDate || v.nextAction, { path: ['nextAction'], message: 'Say what the next action is, or clear its date.' });

export const taskSchema = z.object({
  title: required('Enter what needs doing.'),
  dueDate: text, priority: text, kind: text, applicationId: text, notes: text,
});

export const interviewSchema = z.object({
  applicationId: required('Choose an application.'),
  round: required('Choose a round.'),
  date: required('Choose a date.'),
  time: text, mode: text, interviewer: text, link: text, prepNotes: text, outcome: text,
});

export const settingsSchema = z.object({
  name: text,
  targetRole: text,
  weeklyGoal: z.coerce.number('Enter a number.').int('Enter a whole number.').min(1, 'Enter 1 or more.').max(100, 'Enter 100 or less.'),
  followUpDays: z.coerce.number('Enter a number.').int('Enter a whole number.').min(1, 'Enter 1 or more.').max(60, 'Enter 60 or less.'),
});
