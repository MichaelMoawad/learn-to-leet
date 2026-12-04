// The interview section's curriculum, in order (SPEC section 10). An item with no file yet shows as
// "Coming soon". Each item is `src/content/interview/lessons/<slug>.ts` or `.../drills/<slug>.ts`.
import type { InterviewModuleSlug, WorkspaceKind } from '../interview-schema';

export interface InterviewManifestItem {
  slug: string;
  title: string;
  kind: 'lesson' | 'drill';
  workspace: WorkspaceKind;
}

export interface InterviewModule {
  slug: InterviewModuleSlug;
  title: string;
  blurb: string; // one sentence
  icon: string;  // key into ui/icons.ts
  items: InterviewManifestItem[]; // lessons first, then drills
}

const L = (slug: string, title: string, workspace: WorkspaceKind): InterviewManifestItem => ({ slug, title, kind: 'lesson', workspace });
const D = (slug: string, title: string, workspace: WorkspaceKind): InterviewManifestItem => ({ slug, title, kind: 'drill', workspace });

export const interviewModules: InterviewModule[] = [
  {
    slug: 'async-javascript',
    title: 'Async JavaScript',
    blurb: 'Promises, timers and the event loop, the way frontend rounds test them.',
    icon: 'stack',
    items: [
      L('event-loop', 'The event loop', 'code'),
      L('promise-all', 'Build Promise.all', 'code'),
      L('retry-until-success', 'Retry until it works', 'code'),
      L('concurrency-limit', 'Run N tasks at a time', 'code'),
      L('debounce-and-throttle', 'Debounce and throttle', 'code'),
      L('stale-responses', 'Stale responses and AbortController', 'code'),
      L('closures-and-this', 'Closures and this', 'code'),
      D('promise-all-settled', 'Promise.allSettled', 'code'),
      D('promise-race', 'Promise.race', 'code'),
      D('promise-any', 'Promise.any', 'code'),
      D('feature-flag-client', 'Feature flag client', 'code'),
      D('async-memoize', 'Memoise an async function', 'code'),
      D('promise-pool', 'A reusable task pool', 'code'),
      D('event-emitter', 'Event emitter', 'code'),
      D('curry', 'Curry', 'code'),
      D('promisify', 'Promisify a callback API', 'code'),
    ],
  },
  {
    slug: 'react-js-fundamentals',
    title: 'React and JavaScript fundamentals',
    blurb: 'The edge cases timed theory quizzes love: hooks, coercion, React Native, sockets and tests.',
    icon: 'stack',
    items: [
      L('react-hooks', 'React hooks and stale closures', 'code'),
      L('js-gotchas', 'JavaScript gotchas', 'code'),
      L('react-native-essentials', 'React Native essentials', 'code'),
      L('websockets', 'Real-time with WebSockets', 'code'),
      L('testing-react', 'Testing React', 'code'),
      D('quiz-js-gotchas', 'Quiz: JavaScript gotchas', 'quiz'),
      D('quiz-react-hooks', 'Quiz: React hooks', 'quiz'),
      D('quiz-react-native', 'Quiz: React Native', 'quiz'),
      D('quiz-real-time', 'Quiz: real-time and async', 'quiz'),
      D('quiz-testing-react', 'Quiz: testing React', 'quiz'),
    ],
  },
  {
    slug: 'practical-coding',
    title: 'Practical coding rounds',
    blurb: 'Build a small system, then keep it working as the interviewer adds requirements.',
    icon: 'hash',
    items: [
      L('rate-limiter', 'Design a rate limiter', 'code'),
      L('lru-cache', 'LRU cache, then extend it', 'code'),
      L('voting-system', 'A voting system', 'code'),
      L('file-tags', 'Files, tags and collections', 'code'),
      L('writing-tests', 'Tests that catch bugs', 'testing'),
      D('token-bucket', 'Token bucket limiter', 'code'),
      D('kv-store-transactions', 'Key value store with transactions', 'code'),
      D('leaderboard', 'Live leaderboard', 'code'),
      D('url-router', 'Match URL routes', 'code'),
      D('test-the-cache', 'Test an LRU cache', 'testing'),
    ],
  },
  {
    slug: 'browser-coding',
    title: 'Browser coding in plain JS',
    blurb: 'Build small interfaces with the DOM and no framework, keyboard and screen reader included.',
    icon: 'tree',
    items: [
      L('event-delegation', 'Event delegation: a todo list', 'ui'),
      L('search-as-you-type', 'Search as you type', 'ui'),
      L('render-a-tree', 'Render nested comments', 'ui'),
      L('accessible-form', 'An accessible form', 'ui'),
      D('file-explorer', 'File explorer', 'ui'),
      D('issue-view', 'Issue detail view', 'ui'),
      D('accessible-tabs', 'Accessible tabs', 'ui'),
      D('modal-dialog', 'Modal dialog', 'ui'),
      D('star-rating', 'Star rating', 'ui'),
      D('kanban-columns', 'Kanban columns', 'ui'),
    ],
  },
  {
    slug: 'design',
    title: 'Frontend and system design',
    blurb: 'Talk through a design the way interviewers score it: requirements, data, interfaces and trade-offs.',
    icon: 'graph',
    items: [
      L('design-round-framework', 'How to run a design round', 'design'),
      L('react-performance', 'Speed up a large React app', 'design'),
      D('kanban-board-design', 'Design a Kanban board', 'design'),
      D('tagging-service', 'Tags across many products', 'design'),
      D('color-picker', 'Design a colour picker', 'design'),
      D('image-scraper', 'Design an image scraper', 'design'),
      D('craft-deep-dive', 'How a product works inside', 'design'),
      D('live-notifications', 'Real-time notifications', 'design'),
    ],
  },
  {
    slug: 'behavioural',
    title: 'Values and behavioural',
    blurb: 'Turn your experience into short, specific stories that show ownership and judgement.',
    icon: 'list',
    items: [
      L('star-stories', 'Stories with STAR', 'story'),
      L('values-round', 'The values round', 'story'),
      D('shipped-a-bug', 'You shipped something broken', 'story'),
      D('team-conflict', 'A conflict with a teammate', 'story'),
      D('ownership', 'Owning what nobody asked you to', 'story'),
      D('biggest-failure', 'A real failure', 'story'),
      D('favourite-value', 'Your favourite company value', 'story'),
      D('disagree-and-commit', 'You disagreed with a decision', 'story'),
      D('critique-the-company', 'Critique our direction', 'story'),
      D('why-here', 'Why this company', 'story'),
    ],
  },
  {
    slug: 'ai-engineering',
    title: 'AI and forward deployed engineering',
    blurb: 'Ship reliable LLM features for real customers, and explain every choice you made.',
    icon: 'dp',
    items: [
      L('long-running-llm-jobs', 'Reliable long-running LLM jobs', 'design'),
      L('context-window', 'Fit a big document in context', 'code'),
      D('context-packer', 'Pack a context window', 'code'),
      D('stream-parser', 'Parse a streamed response', 'code'),
      D('backoff-on-429', 'Retry with retry-after', 'code'),
      D('sampling-api', 'An API for model sampling', 'design'),
      D('regulated-deployment', 'Deploying for a regulated customer', 'design'),
      D('vague-customer-problem', 'From a vague ask to a plan', 'design'),
      D('why-an-llm', 'Why an LLM here', 'story'),
      D('project-deep-dive', 'A project deep dive', 'story'),
    ],
  },
];
