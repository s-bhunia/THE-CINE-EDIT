import { createBrowserRouter } from 'react-router';
import App from './App';
import { RouteError } from './components/chrome/RouteError';
import { lazyRoute } from './lib/lazyRetry';
import { ReelRoute } from './routes/reel/ReelRoute';
import { NotFoundRoute } from './routes/not-found/NotFoundRoute';

const SelectsRoute = lazyRoute('SelectsRoute', () =>
  import('./routes/selects/SelectsRoute').then((m) => ({ default: m.SelectsRoute })),
);
const CaseStudyRoute = lazyRoute('CaseStudyRoute', () =>
  import('./routes/case-study/CaseStudyRoute').then((m) => ({
    default: m.CaseStudyRoute,
  })),
);
const LightTableRoute = lazyRoute('LightTableRoute', () =>
  import('./routes/light-table/LightTableRoute').then((m) => ({
    default: m.LightTableRoute,
  })),
);
const TimelineRoute = lazyRoute('TimelineRoute', () =>
  import('./routes/timeline/TimelineRoute').then((m) => ({ default: m.TimelineRoute })),
);
const AboutRoute = lazyRoute('AboutRoute', () =>
  import('./routes/about/AboutRoute').then((m) => ({ default: m.AboutRoute })),
);
const ContactRoute = lazyRoute('ContactRoute', () =>
  import('./routes/contact/ContactRoute').then((m) => ({ default: m.ContactRoute })),
);

export const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    errorElement: <NotFoundRoute />,
    children: [
      {
        errorElement: <RouteError />,
        children: [
          { index: true, element: <ReelRoute /> },
          { path: 'work', element: <SelectsRoute /> },
          { path: 'work/:slug', element: <CaseStudyRoute /> },
          { path: 'stills', element: <LightTableRoute /> },
          { path: 'experience', element: <TimelineRoute /> },
          { path: 'about', element: <AboutRoute /> },
          { path: 'contact', element: <ContactRoute /> },
          { path: '*', element: <NotFoundRoute /> },
        ],
      },
    ],
  },
]);
