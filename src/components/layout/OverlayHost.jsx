import { ActivityModal } from '@/features/activities/ActivityModal';
import { CompanyDrawer } from '@/features/companies/CompanyDrawer';
import { CompanyModal } from '@/features/companies/CompanyModal';
import { ContactDrawer } from '@/features/contacts/ContactDrawer';
import { ContactModal } from '@/features/contacts/ContactModal';
import { TaskModal } from '@/features/followups/TaskModal';
import { InterviewModal } from '@/features/interviews/InterviewModal';
import { SearchModal } from '@/features/search/SearchModal';
import { useUiStore } from '@/store/useUiStore';
import { ConfirmModal } from './ConfirmModal';

const OVERLAYS = {
  activity: ActivityModal,
  company: CompanyModal,
  companyDetails: CompanyDrawer,
  contact: ContactModal,
  contactDetails: ContactDrawer,
  task: TaskModal,
  interview: InterviewModal,
  search: SearchModal,
  confirm: ConfirmModal,
};

/** Renders whichever overlay is open, so any screen can open any of them. */
export function OverlayHost() {
  const { overlay, closeOverlay } = useUiStore();
  if (!overlay) return null;
  const Overlay = OVERLAYS[overlay.type];
  return <Overlay key={overlay.key} {...overlay.props} onClose={closeOverlay} />;
}
