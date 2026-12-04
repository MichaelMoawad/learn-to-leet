// The right column of every interview page (SPEC 10.3). Lazy-loads the view for the workspace kind,
// so a story drill never downloads the code editor, and owns what happens when a workspace is
// solved: markSolved(storageKey, 'done') and Leet's cheer, as the LeetCode sandbox does. Below a
// code, testing, UI or quiz workspace it renders the item's `selfCheck` ("Check yourself" and "They
// might push on"), which never gates done.
import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ComponentType, type LazyExoticComponent } from 'react';
import type { SelfCheck, Workspace, WorkspaceKind } from '../content/interview-schema';
import { useStore } from '../app/store';
import { LeetBubble } from '../mascot/LeetBubble';
import type { WorkspaceProps } from './workspaceProps';
import { SelfCheckPanel } from './selfCheck';

// Each view is its own chunk. The casts narrow nothing at runtime: the dispatcher only ever hands a
// view the workspace kind it was written for.
type AnyView = LazyExoticComponent<ComponentType<WorkspaceProps<Workspace>>>;
const codeView = lazy(() => import('./code/CodeWorkspaceView')) as unknown as AnyView;
const VIEWS: Record<WorkspaceKind, AnyView> = {
  code: codeView,
  testing: codeView,
  ui: lazy(() => import('./ui/UiWorkspaceView')) as unknown as AnyView,
  design: lazy(() => import('./design/DesignWorkspaceView')) as unknown as AnyView,
  story: lazy(() => import('./story/StoryWorkspaceView')) as unknown as AnyView,
  quiz: lazy(() => import('./quiz/QuizWorkspaceView')) as unknown as AnyView,
};

/** Design and story workspaces carry their own rubric and follow-ups, so only these show `selfCheck`. */
const SELF_CHECK_KINDS: ReadonlySet<WorkspaceKind> = new Set(['code', 'testing', 'ui', 'quiz']);

function cheerLine(kind: WorkspaceKind, title: string): string {
  switch (kind) {
    case 'design':
      return `Marked as done. Try ${title} again next week against the clock, it gets faster.`;
    case 'story':
      return 'Marked as done. Now say it out loud once, start to finish, without reading.';
    case 'testing':
      return `Every bug caught. That is ${title} done, nice work.`;
    case 'quiz':
      return `Over the pass mark. That is ${title} done. Try it again with negative marking on.`;
    default:
      return `Every part passes. That is ${title} done, nice work.`;
  }
}

export type WorkspaceViewProps = Omit<WorkspaceProps, 'onSolved'> & {
  /** The item's self-check, shown under code, testing, UI and quiz workspaces. */
  selfCheck?: SelfCheck;
};

export function WorkspaceView(props: WorkspaceViewProps) {
  // Remount per item so every piece of local state starts clean.
  return <WorkspaceInner key={props.storageKey} {...props} />;
}

function WorkspaceInner({ workspace, storageKey, title, problem, selfCheck }: WorkspaceViewProps) {
  const markSolved = useStore((s) => s.markSolved);
  const [cheer, setCheer] = useState(0);
  const bubbleRef = useRef<HTMLDivElement>(null);

  const onSolved = useCallback(() => {
    markSolved(storageKey, 'done');
    setCheer((n) => n + 1);
  }, [markSolved, storageKey]);

  useEffect(() => {
    if (cheer) bubbleRef.current?.scrollIntoView({ block: 'nearest' });
  }, [cheer]);

  const View = VIEWS[workspace.kind];
  return (
    <div className="grid min-w-0 gap-4" data-testid="workspace" data-workspace-kind={workspace.kind}>
      <Suspense fallback={<div className="min-h-[320px]" aria-busy="true" aria-label="Loading the workspace" />}>
        <View workspace={workspace} storageKey={storageKey} title={title} problem={problem} onSolved={onSolved} />
      </Suspense>
      <div ref={bubbleRef} aria-live="polite">
        {cheer > 0 && <LeetBubble key={cheer} pose="cheer" says={cheerLine(workspace.kind, title)} />}
      </div>
      {selfCheck && SELF_CHECK_KINDS.has(workspace.kind) && <SelfCheckPanel selfCheck={selfCheck} storageKey={storageKey} />}
    </div>
  );
}

export default WorkspaceView;
