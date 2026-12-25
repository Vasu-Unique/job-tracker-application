import { Search } from 'lucide-react';
import { Input } from '@/components/ui/Input';

export const SearchInput = ({ value, onChange, label, className }) => (
  <div className={className}>
    <Input type="search" icon={Search} aria-label={label} placeholder={label} value={value} onChange={(e) => onChange(e.target.value)} className="h-10" />
  </div>
);
