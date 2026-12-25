import { CalendarClock, Plus } from 'lucide-react';
import { useState } from 'react';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { TabList, TabPanel, Tabs } from '@/components/ui/Tabs';
import { InterviewCard } from '@/features/interviews/InterviewCard';
import { useJobStore } from '@/store/useJobStore';
import { openOverlay } from '@/store/useUiStore';
import { todayKey } from '@/utils/dates';

const byTime = (a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`);

export default function Interviews() {
  const interviews = useJobStore((s) => s.interviews);
  const [tab, setTab] = useState('upcoming');
  const today = todayKey();
  // A round stays upcoming until its day passes or an outcome is recorded.
  const upcoming = interviews.filter((i) => i.outcome === 'pending' && i.date >= today).sort(byTime);
  const past = interviews.filter((i) => !upcoming.includes(i)).sort((a, b) => byTime(b, a));
  const waiting = past.filter((i) => i.outcome === 'pending').length;
  const add = () => openOverlay('interview');
  const list = (items, emptyTitle, emptyText) => (items.length
    ? <ul className="space-y-3">{items.map((i) => <InterviewCard key={i.id} interview={i} />)}</ul>
    : <Card><EmptyState icon={CalendarClock} title={emptyTitle} description={emptyText} action={<Button onClick={add}>Add interview</Button>} /></Card>);

  return (
    <>
      <PageHeader title="Interviews" description="Rounds, links and preparation in one place.">
        <Button variant="primary" onClick={add}><Plus />Add interview</Button>
      </PageHeader>
      <Tabs value={tab} onValueChange={setTab} className="max-w-3xl">
        <TabList label="Interview rounds" tabs={[{ value: 'upcoming', label: 'Upcoming', count: upcoming.length }, { value: 'past', label: 'Past', count: past.length }]} />
        <div className="pt-5">
          <TabPanel value="upcoming">{list(upcoming, 'No upcoming interviews', 'When a round is scheduled, add it here with the link and your preparation notes.')}</TabPanel>
          <TabPanel value="past">
            {waiting > 0 && <p className="mb-3 text-label text-ink-muted">{waiting === 1 ? 'One past round still needs' : `${waiting} past rounds still need`} an outcome.</p>}
            {list(past, 'No past interviews', 'Completed rounds and their outcomes appear here.')}
          </TabPanel>
        </div>
      </Tabs>
    </>
  );
}
