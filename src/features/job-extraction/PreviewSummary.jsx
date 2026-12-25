import { CircleCheckBig, Info } from 'lucide-react';
import { Card } from '@/components/ui/Card';

/** Fields the extraction looks for. Dates, status and salary are always the user's own. */
export const EXTRACTED_FIELDS = {
  title: 'Job title', companyName: 'Company name', companyIndustry: 'Industry', companyWebsite: 'Company website', description: 'Description', employmentType: 'Employment type',
  experience: 'Experience', postedSalary: 'Salary', skills: 'Skills', city: 'City', state: 'State', country: 'Country', workMode: 'Work mode',
  venue: 'Office location', recruiterName: 'Recruiter name', recruiterDesignation: 'Recruiter designation',
  recruiterEmail: 'Recruiter email', recruiterPhone: 'Recruiter phone', recruiterLinkedin: 'Recruiter LinkedIn',
};

export function PreviewSummary({ result, missing }) {
  const total = Object.keys(EXTRACTED_FIELDS).length;
  const found = total - missing.length;
  const Icon = result.outcome === 'found' ? CircleCheckBig : Info;
  return (
    <Card className="p-5">
      <div className="flex items-center gap-2.5">
        <Icon aria-hidden className="size-5 text-primary" />
        <h2 className="text-section font-semibold">{found} of {total} details found</h2>
      </div>
      <div aria-hidden className="mt-4 h-1.5 rounded-full bg-hover">
        <div className="h-full rounded-full bg-primary" style={{ width: `${(found / total) * 100}%` }} />
      </div>
      <p className="mt-4 text-label text-ink-soft">
        {result.message ?? 'Check each field and correct anything that looks wrong.'} Nothing is saved until you confirm.
      </p>
      {missing.length > 0 && missing.length < 8 && (
        <p className="mt-3 text-label text-ink-muted">Not found: {missing.map((key) => EXTRACTED_FIELDS[key].toLowerCase().replace('linkedin', 'LinkedIn')).join(', ')}.</p>
      )}
    </Card>
  );
}
