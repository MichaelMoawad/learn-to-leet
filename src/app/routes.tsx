import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router';
import Home from '../pages/Home';
import NotFound from '../pages/NotFound';

// The lesson page (visual engine, motion, sandbox) is its own chunk, so the home page stays light.
const LessonPage = lazy(() => import('../pages/LessonPage'));
// Practice pages are lazy too: problem files load one at a time on top of these.
const PracticeList = lazy(() => import('../pages/PracticeList'));
const PracticePage = lazy(() => import('../pages/PracticePage'));
// Interview section (SPEC 10): the hub, lessons and drills, each its own chunk. Workspace views and
// content files load lazily on top of these.
const InterviewHub = lazy(() => import('../pages/InterviewHub'));
const InterviewLessonPage = lazy(() => import('../pages/InterviewLessonPage'));
const InterviewDrillPage = lazy(() => import('../pages/InterviewDrillPage'));

// Dev only: the import sits behind the DEV check so production builds drop the gallery.
const DevVisuals = import.meta.env.DEV
  ? lazy(async () => {
      const [{ default: Page }, { MotionRoot }] = await Promise.all([import('../pages/DevVisuals'), import('./MotionRoot')]);
      return {
        default: () => (
          <MotionRoot>
            <Page />
          </MotionRoot>
        ),
      };
    })
  : null;

/** Shown for the moment the lesson chunk takes to arrive: an empty page in the right colours. */
function PageFallback() {
  return <div className="min-h-dvh" aria-busy="true" />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route
        path="/learn/:slug"
        element={
          <Suspense fallback={<PageFallback />}>
            <LessonPage />
          </Suspense>
        }
      />
      <Route
        path="/practice"
        element={
          <Suspense fallback={<PageFallback />}>
            <PracticeList />
          </Suspense>
        }
      />
      <Route
        path="/practice/:slug"
        element={
          <Suspense fallback={<PageFallback />}>
            <PracticePage />
          </Suspense>
        }
      />
      <Route
        path="/interview"
        element={
          <Suspense fallback={<PageFallback />}>
            <InterviewHub />
          </Suspense>
        }
      />
      <Route
        path="/interview/learn/:slug"
        element={
          <Suspense fallback={<PageFallback />}>
            <InterviewLessonPage />
          </Suspense>
        }
      />
      <Route
        path="/interview/drill/:slug"
        element={
          <Suspense fallback={<PageFallback />}>
            <InterviewDrillPage />
          </Suspense>
        }
      />
      {DevVisuals && (
        <Route
          path="/dev/visuals"
          element={
            <Suspense fallback={null}>
              <DevVisuals />
            </Suspense>
          }
        />
      )}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default AppRoutes;
