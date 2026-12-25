import { ArrowLeft, CalendarPlus, ExternalLink as OpenIcon, Mail, Pencil, Plus, Trash2, UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useShallow } from 'zustand/react/shallow';
import { Avatar } from '@/components/common/Avatar';
import { DueDate } from '@/components/common/DueDate';
import { EmptyState } from '@/components/common/EmptyState';
import { ExternalLink, Fact } from '@/components/common/Fact';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { Textarea } from '@/components/ui/Input';
import { MenuItem, RowMenu } from '@/components/ui/Menu';
import { Select } from '@/components/ui/Select';
import { TabList, TabPanel, Tabs } from '@/components/ui/Tabs';
import { ActivityIcon } from '@/features/activities/ActivityIcon';
import { ActivityItem } from '@/features/activities/ActivityList';
import { StageTrack } from '@/features/applications/StageTrack';
import { StatusMenu } from '@/features/applications/StatusMenu';
import { EmailLink, PhoneLink } from '@/features/contacts/ContactDrawer';
import { TaskItem } from '@/features/followups/TaskItem';
import { InterviewCard } from '@/features/interviews/InterviewCard';
import { confirmDeleteApplication } from '@/features/recordActions';
import { useContactOptions } from '@/features/useOptions';
import { buildTimeline, groupByDate, sortActivities } from '@/services/activityService';
import { nextFollowUps } from '@/services/applicationService';
import { sortTasks } from '@/services/taskService';
import { useJobStore } from '@/store/useJobStore';
import { openOverlay } from '@/store/useUiStore';
import { formatDate, formatLongDate, todayKey } from '@/utils/dates';
import { locationOf } from '@/utils/text';
import { hostOf } from '@/utils/urls';
import NotFound from './NotFound';

function Notes({ application }) {
  const [draft, setDraft] = useState(application.notes);
  const [saved, setSaved] = useState(false);
  // Saved as you type, so switching tabs never loses text.
  const change = (value) => {
    setDraft(value);
    useJobStore.getState().update('applications', application.id, { notes: value });
    setSaved(true);
  };
  return (
    <Card className="p-5">
      <label htmlFor="notes" className="text-section font-semibold">Notes</label>
      <Textarea id="notes" rows={12} className="mt-3" value={draft} onChange={(e) => change(e.target.value)} placeholder="Research, questions to ask, what matters about this role" />
      <p role="status" className="mt-2 text-label text-ink-muted">{saved ? 'Saved' : 'Notes save as you type.'}</p>
    </Card>
  );
}

function Contact({ application }) {
  const contact = useJobStore((s) => s.contacts.find((c) => c.id === application.contactId));
  const options = useContactOptions();
  const link = (contactId) => useJobStore.getState().update('applications', application.id, { contactId });
  return (
    <Card>
      <CardHeader
        title="Recruiter"
        action={contact && (
          <RowMenu label="Recruiter actions">
            <MenuItem icon={Pencil} onSelect={() => openOverlay('contact', { contact })}>Edit details</MenuItem>
            <MenuItem icon={Trash2} onSelect={() => link('')}>Unlink from this job</MenuItem>
          </RowMenu>
        )}
      />
      <div className="p-5 pt-4">
        {contact ? (
          <>
            <button type="button" onClick={() => openOverlay('contactDetails', { id: contact.id })} className="flex items-center gap-3 rounded-control text-left">
              <Avatar name={contact.name} round />
              <span><span className="block font-semibold">{contact.name}</span><span className="block text-label text-ink-muted">{contact.designation || 'Role not added'}</span></span>
            </button>
            <dl className="mt-4 space-y-3">
              <Fact label="Email">{contact.email && <EmailLink email={contact.email} />}</Fact>
              <Fact label="Phone">{contact.phone && <PhoneLink phone={contact.phone} />}</Fact>
              {contact.linkedin && <Fact label="LinkedIn"><ExternalLink href={contact.linkedin}>View profile</ExternalLink></Fact>}
            </dl>
          </>
        ) : (
          <>
            <p className="text-ink-muted">No one linked yet.</p>
            {options.length > 0 && <Select size="sm" aria-label="Link an existing contact" className="mt-3" placeholder="Link a saved contact" value="" onValueChange={link} options={options} />}
            <Button size="sm" variant="soft" className="mt-2" onClick={() => openOverlay('contact', { applicationId: application.id, defaults: { companyId: application.companyId } })}><UserPlus />Add new contact</Button>
          </>
        )}
      </div>
    </Card>
  );
}

function Company({ company }) {
  const count = useJobStore((s) => s.applications.filter((a) => a.companyId === company.id).length);
  return (
    <Card>
      <CardHeader title="Company" />
      <div className="p-5 pt-4">
        <button type="button" onClick={() => openOverlay('companyDetails', { id: company.id })} className="flex items-center gap-3 rounded-control text-left">
          <Avatar name={company.name} />
          <span><span className="block font-semibold">{company.name}</span><span className="block text-label text-ink-muted">{count === 1 ? 'Only this role' : `${count} roles tracked`}</span></span>
        </button>
        <dl className="mt-4 space-y-3">
          <Fact label="Industry">{company.industry}</Fact>
          <Fact label="Location">{company.location}</Fact>
          <Fact label="Website">{company.website && <ExternalLink href={company.website}>{hostOf(company.website)}</ExternalLink>}</Fact>
        </dl>
      </div>
    </Card>
  );
}

export default function ApplicationDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const application = useJobStore((s) => s.applications.find((a) => a.id === id));
  const company = useJobStore((s) => s.companies.find((c) => c.id === application?.companyId));
  const data = useJobStore(useShallow(({ activities, interviews, tasks }) => ({ activities, interviews, tasks })));
  if (!application || !company) return <NotFound what="application" />;

  const mine = (list) => list.filter((r) => r.applicationId === id);
  const activities = sortActivities(mine(data.activities));
  const interviews = mine(data.interviews).sort((a, b) => a.date.localeCompare(b.date));
  const tasks = sortTasks(mine(data.tasks));
  const openTasks = tasks.filter((t) => !t.completed);
  const followUp = nextFollowUps(data.tasks).get(id);
  const nextInterview = interviews.find((i) => i.outcome === 'pending' && i.date >= todayKey());
  const timeline = buildTimeline(application, data);
  const place = locationOf(application);
  const activityDefaults = { applicationId: id, companyId: application.companyId, contactId: application.contactId };
  const addActivity = () => openOverlay('activity', { defaults: activityDefaults });
  const addInterview = () => openOverlay('interview', { defaults: { applicationId: id } });
  const addTask = () => openOverlay('task', { defaults: { applicationId: id } });

  const tabs = [
    { value: 'overview', label: 'Overview' },
    { value: 'communication', label: 'Communication', count: activities.length },
    { value: 'interviews', label: 'Interviews', count: interviews.length },
    { value: 'tasks', label: 'Tasks', count: openTasks.length },
    { value: 'notes', label: 'Notes' },
    { value: 'timeline', label: 'Timeline' },
  ];
  const tab = tabs.some((t) => t.value === params.get('tab')) ? params.get('tab') : 'overview';

  return (
    <>
      <Button variant="link" asChild className="mb-4"><Link to="/applications"><ArrowLeft />All applications</Link></Button>

      <Card className="overflow-hidden">
        <div className="bg-wash px-5 pt-6 pb-4 sm:px-7">
          <div className="flex flex-wrap items-start gap-4">
            <Avatar name={company.name} size="lg" className="bg-surface" />
            <div className="min-w-0 flex-1 basis-56">
              <h1 className="text-page font-semibold break-words">{application.title}</h1>
              <p className="mt-1 text-ink-soft">{[company.name, place, application.workMode].filter(Boolean).join(' · ')}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {application.url && <Button asChild><ExternalLink href={application.url} className="text-ink! no-underline!"><OpenIcon />Job posting</ExternalLink></Button>}
              <Button asChild><Link to="edit"><Pencil />Edit</Link></Button>
              <RowMenu label="More actions">
                <MenuItem icon={Trash2} danger onSelect={() => confirmDeleteApplication(id, () => navigate('/applications'))}>Delete application</MenuItem>
              </RowMenu>
            </div>
          </div>
        </div>
        <div className="space-y-5 px-5 pt-1 pb-6 sm:px-7">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <StatusMenu application={application} large />
            <p className="text-label text-ink-muted">{application.dateApplied ? `Applied ${formatDate(application.dateApplied)}` : 'Not applied yet'}{application.source && ` via ${application.source}`}</p>
            {followUp && <p className="text-label text-ink-muted">Follow up: <DueDate date={followUp.dueDate} /></p>}
            {nextInterview && <p className="text-label text-ink-muted">{nextInterview.round}: <DueDate date={nextInterview.date} /></p>}
          </div>
          <StageTrack application={application} labels />
        </div>
      </Card>

      <div className="mt-6 flex flex-wrap gap-2.5">
        <Button variant="primary" onClick={addActivity}><Mail />Add activity</Button>
        <Button onClick={addTask}><Plus />Add task</Button>
        <Button onClick={addInterview}><CalendarPlus />Add interview</Button>
      </div>

      <div className="mt-5 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <Tabs value={tab} onValueChange={(v) => setParams({ tab: v }, { replace: true })} className="min-w-0">
          <TabList tabs={tabs} label="Application sections" />
          <div className="pt-5">
            <TabPanel value="overview" className="space-y-5">
              <Card>
                <CardHeader title="Job overview" />
                <dl className="grid grid-cols-2 gap-x-4 gap-y-5 p-5 sm:grid-cols-3">
                  <Fact label="Employment type">{application.employmentType}</Fact>
                  <Fact label="Experience">{application.experience}</Fact>
                  <Fact label="Salary in the posting">{application.postedSalary}</Fact>
                  <Fact label="Your salary expectation">{application.salaryExpectation}</Fact>
                  <Fact label="Location">{place}</Fact>
                  <Fact label="Work mode">{application.workMode}</Fact>
                  <Fact label="Office or venue">{application.venue}</Fact>
                  <Fact label="Required skills" className="col-span-2 sm:col-span-3">
                    {application.skills.length > 0 && <span className="mt-1 flex flex-wrap gap-1.5">{application.skills.map((s) => <Badge key={s} className="rounded-chip!">{s}</Badge>)}</span>}
                  </Fact>
                </dl>
              </Card>
              <Card>
                <CardHeader title="Job description" />
                <p className="max-w-prose p-5 leading-relaxed whitespace-pre-line break-words text-ink-soft">{application.description || 'No description saved.'}</p>
              </Card>
            </TabPanel>

            <TabPanel value="communication">
              <Card className="px-5">
                {activities.length
                  ? <ul className="divide-y divide-line">{activities.map((a) => <ActivityItem key={a.id} activity={a} />)}</ul>
                  : <EmptyState icon={Mail} title="No communication yet" description="Record emails, LinkedIn messages, calls and submissions for this role." action={<Button onClick={addActivity}>Add activity</Button>} />}
              </Card>
            </TabPanel>

            <TabPanel value="interviews">
              {interviews.length
                ? <ul className="space-y-3">{interviews.map((i) => <InterviewCard key={i.id} interview={i} hideApplication />)}</ul>
                : <Card><EmptyState icon={CalendarPlus} title="No interview rounds yet" description="Add each round with its time, link and preparation notes." action={<Button onClick={addInterview}>Add interview</Button>} /></Card>}
            </TabPanel>

            <TabPanel value="tasks">
              <Card className="px-5">
                {tasks.length
                  ? <ul className="divide-y divide-line">{tasks.map((t) => <TaskItem key={t.id} task={t} />)}</ul>
                  : <EmptyState icon={Plus} title="No tasks for this role" description="A follow-up here shows as the next follow-up date in your list." action={<Button onClick={addTask}>Add task</Button>} />}
              </Card>
            </TabPanel>

            <TabPanel value="notes"><Notes key={id} application={application} /></TabPanel>

            <TabPanel value="timeline">
              <Card className="p-5">
                {groupByDate(timeline).map(({ date, entries }) => (
                  <section key={date} className="not-first:mt-6">
                    <h2 className="mb-3 text-label font-semibold text-ink-muted">{formatLongDate(date)}</h2>
                    <ol>
                      {entries.map((entry) => (
                        <li key={entry.id} className="relative flex gap-4 pb-4 last:pb-0">
                          <span aria-hidden className="absolute top-9 bottom-0 left-4.5 w-px bg-line [li:last-child>&]:hidden" />
                          <ActivityIcon type={entry.kind} />
                          <div className="min-w-0 pt-1.5">
                            <p className="font-medium">{entry.title}</p>
                            {(entry.meta || entry.detail) && <p className="mt-0.5 text-label whitespace-pre-line text-ink-muted">{[entry.meta, entry.detail].filter(Boolean).join(' · ')}</p>}
                          </div>
                        </li>
                      ))}
                    </ol>
                  </section>
                ))}
              </Card>
            </TabPanel>
          </div>
        </Tabs>

        <aside aria-label="People and company" className="grid gap-5 sm:grid-cols-2 xl:grid-cols-1">
          <Contact application={application} />
          <Company company={company} />
        </aside>
      </div>
    </>
  );
}
