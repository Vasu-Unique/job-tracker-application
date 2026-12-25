import { SearchX } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/Button';

export default function NotFound({ what = 'page' }) {
  return (
    <EmptyState
      icon={SearchX}
      title={`This ${what} doesn't exist`}
      description="It may have been deleted, or the address is wrong."
      action={<Button asChild><Link to={what === 'application' ? '/applications' : '/'}>{what === 'application' ? 'All applications' : 'Go to dashboard'}</Link></Button>}
      className="py-24"
    />
  );
}
