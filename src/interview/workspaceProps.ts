// Props every interview workspace view takes (SPEC section 10.4). The platform renders
// src/interview/WorkspaceView.tsx, which lazy-loads the view for the workspace kind:
//   code, testing  -> src/interview/code/CodeWorkspaceView.tsx  (default export)
//   ui             -> src/interview/ui/UiWorkspaceView.tsx      (default export)
//   design         -> src/interview/design/DesignWorkspaceView.tsx
//   story          -> src/interview/story/StoryWorkspaceView.tsx
//   quiz           -> src/interview/quiz/QuizWorkspaceView.tsx
import type { Problem } from '../content/schema';
import type { Workspace } from '../content/interview-schema';

export interface WorkspaceProps<W extends Workspace = Workspace> {
  workspace: W;
  /** 'interview:<slug>'. Drafts: useStore setDraft(storageKey, fileKey, text) with fileKey e.g. 'ts', 'html', 'css', 'js', 'notes:<n>'. */
  storageKey: string;
  title: string;
  /** For the "Problem" button, as in the LeetCode sandbox. */
  problem: Problem;
  /** Call once when every part passes (code, testing, ui), the user marks the self-check done (design, story) or a quiz run reaches the pass mark (quiz). The platform calls markSolved(storageKey, 'done'). */
  onSolved(): void;
}
