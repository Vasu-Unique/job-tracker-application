import { useEffect } from 'react';
import { RouterProvider, createBrowserRouter, createMemoryRouter, useSearchParams } from 'react-router-dom';
import { Toaster } from 'sonner';
import { MainLayout } from '@/components/layout/MainLayout';
import Activities from '@/pages/Activities';
import AddApplication from '@/pages/AddApplication';
import ApplicationDetails from '@/pages/ApplicationDetails';
import Applications from '@/pages/Applications';
import Companies from '@/pages/Companies';
import Contacts from '@/pages/Contacts';
import Dashboard from '@/pages/Dashboard';
import EditApplication from '@/pages/EditApplication';
import Interviews from '@/pages/Interviews';
import NotFound from '@/pages/NotFound';
import Settings from '@/pages/Settings';
import Tasks from '@/pages/Tasks';

function NewApplicationRoute() {
  const [params] = useSearchParams();
  return <AddApplication startStatus={params.get('status')} />;
}

const routes = [
  {
    path: '/',
    element: <MainLayout />,
    children: [
      { index: true, element: <Dashboard />, handle: 'Dashboard' },
      { path: 'applications', element: <Applications />, handle: 'Applications' },
      { path: 'applications/new', element: <NewApplicationRoute />, handle: 'Add application' },
      { path: 'applications/:id', element: <ApplicationDetails />, handle: 'Application' },
      { path: 'applications/:id/edit', element: <EditApplication />, handle: 'Edit application' },
      { path: 'companies', element: <Companies />, handle: 'Companies' },
      { path: 'contacts', element: <Contacts />, handle: 'Contacts' },
      { path: 'activities', element: <Activities />, handle: 'Activities' },
      { path: 'tasks', element: <Tasks />, handle: 'Follow-ups & Tasks' },
      { path: 'interviews', element: <Interviews />, handle: 'Interviews' },
      { path: 'settings', element: <Settings />, handle: 'Settings' },
      { path: '*', element: <NotFound />, handle: 'Not found' },
    ],
  },
];

// The hosted preview cannot change its address, so it keeps the route in memory.
const createRouter = import.meta.env.VITE_ROUTER === 'memory' ? createMemoryRouter : createBrowserRouter;
const router = createRouter(routes, { basename: import.meta.env.VITE_ROUTER === 'memory' ? '/' : import.meta.env.BASE_URL });

export default function App() {
  useEffect(() => {
    const title = () => {
      const name = router.state.matches.at(-1)?.route.handle;
      document.title = import.meta.env.VITE_ROUTER === 'memory' || !name ? 'Trackly job tracker' : `${name} · Trackly`;
    };
    title();
    return router.subscribe(title);
  }, []);

  return (
    <>
      <RouterProvider router={router} />
      <Toaster
        position="bottom-right"
        toastOptions={{
          unstyled: true,
          classNames: {
            toast: 'flex w-[min(22rem,calc(100vw-2rem))] items-center gap-3 rounded-card border border-line bg-surface p-4 font-sans text-sm text-ink shadow-menu',
            content: 'min-w-0 flex-1',
            title: 'font-semibold',
            description: 'mt-0.5 text-label text-ink-muted',
            actionButton: 'h-8 shrink-0 rounded-control border border-line-strong px-3 text-label font-semibold hover:bg-hover',
          },
        }}
      />
    </>
  );
}
