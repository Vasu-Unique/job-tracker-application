import { shiftDays, todayKey } from '@/utils/dates';

export const DEFAULT_SETTINGS = { name: '', targetRole: '', weeklyGoal: 5, followUpDays: 5, isSample: false };

export const emptyData = () => ({
  companies: [], contacts: [], applications: [], activities: [], tasks: [], interviews: [], jobSources: [],
});

/**
 * Sample workspace. All companies and people are fictional. Dates are relative to today so
 * the dashboard always has something overdue, due and upcoming to show.
 */
export function buildSampleData(today = todayKey()) {
  const day = (offset) => shiftDays(today, offset);
  const stamp = (offset, time = '10:00:00') => new Date(`${day(offset)}T${time}`).toISOString();
  const dated = (created, updated = created) => ({ createdAt: stamp(created), updatedAt: stamp(updated) });

  const companies = [
    ['c1', 'Northlane Systems', 'https://northlane.example', 'Bengaluru, India', 'Logistics software', 'Design team of 12. Strong design system culture.'],
    ['c2', 'Meridian Health', 'https://meridianhealth.example', 'Hyderabad, India', 'Healthcare', ''],
    ['c3', 'Paperkite Studio', 'https://paperkite.example', 'Chennai, India', 'Design agency', 'Referred by a former colleague.'],
    ['c4', 'Ledgerly', 'https://ledgerly.example', 'Mumbai, India', 'Fintech', 'Small design team reporting to the CPO.'],
    ['c5', 'Cobalt Commerce', 'https://cobaltcommerce.example', 'Bengaluru, India', 'E-commerce', ''],
    ['c6', 'Fieldnote', 'https://fieldnote.example', 'Remote', 'Productivity', ''],
    ['c7', 'Tessel Mobility', 'https://tessel.example', 'Pune, India', 'Mobility', ''],
    ['c8', 'Brightwell Learning', 'https://brightwell.example', 'Chennai, India', 'Education', ''],
  ].map(([id, name, website, location, industry, notes], i) => ({
    id, name, website, location, industry, notes, ...dated(-55 + i * 5),
  }));

  const contacts = [
    ['p1', 'Ananya Rao', 'Talent Partner', 'ananya.rao@northlane.example', '+91 555 010 0141', 'c1'],
    ['p2', 'Vikram Shah', 'Head of Design', 'vikram@northlane.example', '', 'c1'],
    ['p3', 'Leena Thomas', 'HR Manager', 'leena.thomas@meridianhealth.example', '+91 555 010 0177', 'c2'],
    ['p4', 'Rohit Menon', 'Studio Director', 'rohit@paperkite.example', '', 'c3'],
    ['p5', 'Farah Khan', 'Senior Recruiter', 'farah.khan@ledgerly.example', '+91 555 010 0112', 'c4'],
    ['p6', 'Dev Iyer', 'Recruiter', 'dev.iyer@tessel.example', '', 'c7'],
  ].map(([id, name, designation, email, phone, companyId], i) => ({
    id, name, designation, email, phone, companyId, linkedin: '', notes: '', ...dated(-45 + i * 5),
  }));

  // [id, title, company, contact, city, state, mode, source, applied, status, path, experience, skills, salary]
  const applications = [
    ['a1', 'Senior Product Designer', 'c1', 'p1', 'Bengaluru', 'Karnataka', 'Hybrid', 'LinkedIn', -24, 'interview', [[-24, 'applied'], [-19, 'contacted'], [-13, 'assessment'], [-6, 'interview']], '5-8 years', ['Figma', 'Design systems', 'User research'], '₹28 LPA'],
    ['a2', 'Product Designer', 'c4', 'p5', 'Mumbai', 'Maharashtra', 'On-site', 'Company website', -38, 'offer', [[-38, 'applied'], [-33, 'contacted'], [-27, 'interview'], [-3, 'offer']], '4-6 years', ['Figma', 'Prototyping', 'Fintech'], '₹26 LPA'],
    ['a3', 'UX Designer', 'c2', 'p3', 'Hyderabad', 'Telangana', 'Hybrid', 'Naukri', -16, 'assessment', [[-16, 'applied'], [-10, 'contacted'], [-4, 'assessment']], '3-6 years', ['Wireframing', 'Accessibility', 'Figma'], '₹22 LPA'],
    ['a4', 'Interaction Designer', 'c3', 'p4', 'Chennai', 'Tamil Nadu', 'On-site', 'Referral', -11, 'contacted', [[-11, 'applied'], [-5, 'contacted']], '3+ years', ['Motion design', 'Prototyping'], ''],
    ['a5', 'Product Designer, Checkout', 'c5', '', 'Bengaluru', 'Karnataka', 'Hybrid', 'LinkedIn', -8, 'applied', [[-8, 'applied']], '4+ years', ['Figma', 'A/B testing'], '₹25 LPA'],
    ['a6', 'Design Engineer', 'c6', '', '', '', 'Remote', 'Company website', -5, 'applied', [[-5, 'applied']], '4+ years', ['React', 'CSS', 'Figma'], ''],
    ['a7', 'Senior UX Designer', 'c7', 'p6', 'Pune', 'Maharashtra', 'Hybrid', 'Indeed', -31, 'rejected', [[-31, 'applied'], [-25, 'contacted'], [-18, 'interview'], [-9, 'rejected']], '6+ years', ['Service design', 'User research'], '₹27 LPA'],
    ['a8', 'UI Designer', 'c8', '', 'Chennai', 'Tamil Nadu', 'On-site', 'Naukri', -29, 'withdrawn', [[-29, 'applied'], [-20, 'withdrawn']], '2-4 years', ['Visual design', 'Illustration'], ''],
    ['a9', 'Lead Product Designer', 'c5', '', 'Bengaluru', 'Karnataka', 'Hybrid', 'LinkedIn', null, 'interested', [], '8+ years', ['Leadership', 'Design systems'], ''],
    ['a10', 'Product Designer, Mobile', 'c2', 'p3', 'Hyderabad', 'Telangana', 'Remote', 'LinkedIn', -2, 'applied', [[-2, 'applied']], '3-5 years', ['iOS', 'Android', 'Figma'], '₹23 LPA'],
    ['a11', 'Design Systems Designer', 'c1', 'p2', 'Bengaluru', 'Karnataka', 'Remote', 'Referral', -45, 'on_hold', [[-45, 'applied'], [-36, 'contacted'], [-22, 'on_hold']], '5+ years', ['Design systems', 'Design tokens'], ''],
    ['a12', 'Product Designer', 'c8', '', 'Chennai', 'Tamil Nadu', 'Hybrid', 'Company website', null, 'interested', [], '3+ years', ['Figma', 'User research'], ''],
  ].map(([id, title, companyId, contactId, city, state, workMode, source, applied, status, path, experience, skills, salaryExpectation], i) => {
    const created = (applied ?? -1) - 1;
    const company = companies.find((c) => c.id === companyId);
    const steps = [[created, 'interested'], ...path];
    return {
      id, title, companyId, contactId, city, state, workMode, source, status, experience, skills, salaryExpectation,
      country: city ? 'India' : '',
      venue: '',
      postedSalary: '',
      employmentType: 'Full-time',
      url: `${company.website}/careers/${title.toLowerCase().replace(/[^a-z]+/g, '-')}-${101 + i}`,
      dateApplied: applied === null ? '' : day(applied),
      description: `${company.name} is hiring for the role of ${title}, working with product and engineering from early discovery through to launch.\n\nYou will run research with customers, shape flows and prototypes, and look after the quality of what ships.`,
      notes: id === 'a1' ? 'Portfolio order: warehouse app first, then the design system case study. Ask how design and research are staffed.' : '',
      statusHistory: steps.map(([offset, to], n) => ({ from: steps[n - 1]?.[1] ?? null, to, at: stamp(offset, '11:30:00') })),
      ...dated(created, path.at(-1)?.[0] ?? created),
    };
  });

  const companyOf = (applicationId) => applications.find((a) => a.id === applicationId).companyId;

  const activities = [
    ['v1', 'email', 'a1', 'p1', 'Portfolio presentation confirmed', -1, 'Panel of three. 45 minutes to present, 15 for questions.', 'Prepare two case studies'],
    ['v2', 'phone', 'a2', 'p5', 'Offer call', -3, 'Walked through the package. Written offer to follow by email.', 'Reply with questions'],
    ['v3', 'email', 'a3', 'p3', 'Design assignment received', -4, 'Redesign an appointment booking flow. Six hours suggested.', 'Submit assignment'],
    ['v4', 'linkedin', 'a4', 'p4', 'Intro message from studio director', -5, 'Asked for availability and a portfolio link.', 'Send portfolio'],
    ['v5', 'career_page', 'a6', '', 'Application submitted', -5, 'Applied with the design engineering CV.', ''],
    ['v6', 'email', 'a10', 'p3', 'Asked about the mobile role', -2, 'Mentioned the ongoing UX Designer process.', ''],
    ['v7', 'email', 'a7', 'p6', 'Update on application', -9, 'Went with a candidate with automotive experience. Keen to stay in touch.', ''],
    ['v8', 'linkedin', 'a1', 'p2', 'Connected with Head of Design', -17, 'Short chat about how the team works.', ''],
    ['v9', 'career_page', 'a5', '', 'Application submitted', -8, '', 'Find the hiring manager'],
    ['v10', 'phone', 'a7', 'p6', 'Recruiter screening call', -25, 'Notice period and salary discussed.', ''],
  ].map(([id, type, applicationId, contactId, subject, offset, notes, nextAction]) => ({
    id, type, applicationId, contactId, subject, notes, nextAction,
    companyId: companyOf(applicationId), date: day(offset), ...dated(offset),
  }));

  const tasks = [
    ['t1', 'Send portfolio to Rohit', 'a4', -1, 'high', 'follow_up', null],
    ['t2', 'Reply to Ledgerly with offer questions', 'a2', 0, 'high', 'follow_up', null],
    ['t3', 'Submit booking flow assignment', 'a3', 0, 'high', 'todo', null],
    ['t4', 'Rehearse portfolio presentation', 'a1', 1, 'medium', 'todo', null],
    ['t5', 'Follow up on checkout role', 'a5', 2, 'medium', 'follow_up', null],
    ['t6', 'Follow up with Fieldnote', 'a6', 4, 'low', 'follow_up', null],
    ['t7', 'Follow up with Leena about mobile role', 'a10', 5, 'medium', 'follow_up', null],
    ['t8', 'Update résumé with latest project', '', -2, 'medium', 'todo', -2],
    ['t9', 'Thank Ananya after screening', 'a1', -12, 'low', 'follow_up', -12],
  ].map(([id, title, applicationId, due, priority, kind, done]) => ({
    id, title, applicationId, priority, kind, notes: '', dueDate: day(due), completed: done !== null,
    completedAt: done === null ? null : stamp(done, '17:00:00'), ...dated(due - 4),
  }));

  const interviews = [
    ['i1', 'a1', 'HR screening', -14, '11:00', 'Phone call', 'Ananya Rao', '', 'Notice period, salary range, why logistics.', 'passed'],
    ['i2', 'a1', 'Portfolio presentation', 2, '15:00', 'Video call', 'Vikram Shah and two designers', 'https://meet.example/northlane-panel', 'Two case studies, 45 minutes. Bring metrics for the warehouse app.', 'pending'],
    ['i3', 'a2', 'Technical interview', -20, '14:30', 'Video call', 'Design lead', '', '', 'passed'],
    ['i4', 'a2', 'Final discussion', -8, '16:00', 'In person', 'CPO', '', '', 'passed'],
    ['i5', 'a3', 'Design assignment', 0, '18:00', 'Take-home', 'Leena Thomas', '', 'Submit as a Figma link with a short write-up.', 'pending'],
    ['i6', 'a7', 'Technical interview', -15, '10:00', 'Video call', 'Hiring panel', '', '', 'failed'],
    ['i7', 'a2', 'Offer discussion', 3, '12:00', 'Phone call', 'Farah Khan', '', 'Ask about joining date, bonus and hybrid days.', 'pending'],
  ].map(([id, applicationId, round, offset, time, mode, interviewer, link, prepNotes, outcome]) => ({
    id, applicationId, round, time, mode, interviewer, link, prepNotes, outcome,
    date: day(offset), ...dated(Math.min(offset, 0) - 5),
  }));

  const jobSources = applications.map((a) => ({
    id: `s-${a.id}`, name: a.source, url: a.url, applicationId: a.id, createdAt: a.createdAt, updatedAt: a.createdAt,
  }));

  return { companies, contacts, applications, activities, tasks, interviews, jobSources };
}
