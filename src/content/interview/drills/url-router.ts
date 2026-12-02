// Drill with a CODE workspace: class design with follow-up requirements (SPEC 10.3).
// Tests in parts 1 and 2 read `.name` and `.params` of the match instead of comparing the whole
// result, because part 3 adds a `query` field. No em or en dashes anywhere.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'url-router',
  title: 'Match URL routes',
  module: 'practical-coding',
  topic: 'Route matching',
  difficulty: 'medium',
  minutes: 30,
  problem: {
    statement: [
      'Write a `Router` class that maps URL paths to named routes, like the core of a web framework.',
      '`add(pattern, name)` registers a pattern such as /users/:id/posts. A segment starting with a colon is a parameter that matches exactly one non-empty segment of the path. Every other segment must match literally.',
      '`match(path)` returns `{ name, params }` for the matching route, where params maps each parameter name to the text it matched, or `null` when nothing matches. A trailing slash makes no difference, so /users/ and /users are the same path, and the root path is /.',
    ],
    examples: [
      {
        input: 'add("/users/:id", "user"); match("/users/42")',
        output: '{ name: "user", params: { id: "42" } }',
      },
      {
        input: 'match("/users")',
        output: 'null',
        note: 'The parameter segment is missing.',
      },
      {
        input: 'add("/about", "about"); match("/about/")',
        output: '{ name: "about", params: {} }',
      },
    ],
    constraints: ['Paths start with a slash.', 'Parameter values are plain strings, no decoding needed in part 1.'],
  },
  workspace: {
    kind: 'code',
    exports: ['Router'],
    starter: `type Match = { name: string; params: Record<string, string> };

class Router {
  // Register a pattern like "/users/:id" under a route name.
  add(pattern: string, name: string): void {
    // Store the route somewhere your match method can find it.
  }

  // Find the route for this path and return its name and params, or null.
  match(path: string): Match | null {
    // Replace this line with your version.
    return null;
  }
}
`,
    solution: `type Params = Record<string, string>;
type Match = { name: string; params: Params; query: Record<string, string> };
type Route = { name: string; keys: string[] };

// A trie of segments: literal children, at most one parameter child, an optional wildcard route.
type Node = { literal: Map<string, Node>; param: Node | null; route: Route | null; wildcard: Route | null };

const newNode = (): Node => ({ literal: new Map(), param: null, route: null, wildcard: null });
// Splitting on "/" and dropping empty pieces makes trailing slashes and the root path free.
const split = (path: string): string[] => path.split('/').filter((s) => s !== '');

class Router {
  private root = newNode();

  add(pattern: string, name: string): void {
    let node = this.root;
    const keys: string[] = [];
    for (const seg of split(pattern)) {
      if (seg === '*') {
        node.wildcard = { name, keys: [...keys, '*'] };
        return;
      }
      if (seg[0] === ':') {
        keys.push(seg.slice(1));
        if (!node.param) node.param = newNode();
        node = node.param;
      } else {
        let next = node.literal.get(seg);
        if (!next) {
          next = newNode();
          node.literal.set(seg, next);
        }
        node = next;
      }
    }
    node.route = { name, keys };
  }

  match(path: string): Match | null {
    const q = path.indexOf('?');
    const pathname = q === -1 ? path : path.slice(0, q);
    const found = this.search(this.root, split(pathname), 0, []);
    if (!found) return null;
    const params: Params = {};
    found.route.keys.forEach((key, i) => {
      params[key] = found.values[i];
    });
    return { name: found.route.name, params, query: q === -1 ? {} : parseQuery(path.slice(q + 1)) };
  }

  // Try literal, then parameter, then wildcard at each segment, and back up when a branch dead-ends.
  private search(
    node: Node,
    segs: string[],
    i: number,
    values: string[],
  ): { route: Route; values: string[] } | null {
    if (i === segs.length) return node.route ? { route: node.route, values } : null;
    const seg = segs[i];
    const literal = node.literal.get(seg);
    if (literal) {
      const hit = this.search(literal, segs, i + 1, values);
      if (hit) return hit;
    }
    if (node.param) {
      const hit = this.search(node.param, segs, i + 1, [...values, seg]);
      if (hit) return hit;
    }
    if (node.wildcard) return { route: node.wildcard, values: [...values, segs.slice(i).join('/')] };
    return null;
  }
}

function parseQuery(text: string): Record<string, string> {
  const query: Record<string, string> = {};
  for (const pair of text.split('&')) {
    if (pair === '') continue;
    const eq = pair.indexOf('=');
    const key = eq === -1 ? pair : pair.slice(0, eq);
    const value = eq === -1 ? '' : pair.slice(eq + 1);
    query[decodeURIComponent(key)] = decodeURIComponent(value); // a repeated key: the last one wins
  }
  return query;
}
`,
    parts: [
      {
        title: 'Static and parameter routes',
        brief: [
          'Build `add` and `match` as described. A static route has params `{}`. A path with a different number of segments does not match, a parameter never matches an empty segment, and trailing slashes are ignored. Read your result as `match.name` and `match.params`.',
        ],
        tests: [
          {
            name: 'matches a static route',
            code: `const router = new Router();
router.add('/about', 'about');
const m = router.match('/about');
expect(m.name).toBe('about');
expect(m.params).toEqual({});`,
          },
          {
            name: 'captures a parameter',
            code: `const router = new Router();
router.add('/users/:id', 'user');
const m = router.match('/users/42');
expect(m.name).toBe('user');
expect(m.params).toEqual({ id: '42' });`,
          },
          {
            name: 'captures several parameters in order',
            code: `const router = new Router();
router.add('/teams/:team/members/:member', 'member');
const m = router.match('/teams/red/members/ana');
expect(m.params).toEqual({ team: 'red', member: 'ana' });`,
          },
          {
            name: 'returns null when nothing matches',
            code: `const router = new Router();
router.add('/about', 'about');
expect(router.match('/contact')).toBeNull();
expect(new Router().match('/')).toBeNull();`,
          },
          {
            name: 'the segment count has to match',
            code: `const router = new Router();
router.add('/users/:id', 'user');
expect(router.match('/users')).toBeNull();
expect(router.match('/users/42/posts')).toBeNull();`,
          },
          {
            name: 'literal segments must be equal',
            code: `const router = new Router();
router.add('/users/:id/posts', 'posts');
expect(router.match('/people/42/posts')).toBeNull();
expect(router.match('/users/42/likes')).toBeNull();`,
          },
          {
            name: 'a trailing slash makes no difference',
            code: `const router = new Router();
router.add('/users/:id', 'user');
router.add('/about/', 'about');
expect(router.match('/users/42/').name).toBe('user');
expect(router.match('/about').name).toBe('about');`,
          },
          {
            name: 'the root path matches the root route',
            code: `const router = new Router();
router.add('/', 'home');
expect(router.match('/').name).toBe('home');
expect(router.match('/anything')).toBeNull();`,
          },
        ],
      },
      {
        title: 'Wildcards and route precedence',
        brief: [
          'Add a `*` segment as the last part of a pattern. It matches the rest of the path, at least one segment, and puts it in `params["*"]` joined by slashes. When several routes fit, prefer a literal segment over a parameter over a wildcard, deciding one segment at a time from the left, whatever order the routes were added in.',
        ],
        tests: [
          {
            name: 'a wildcard captures the rest of the path',
            code: `const router = new Router();
router.add('/files/*', 'file');
const m = router.match('/files/docs/2024/report.pdf');
expect(m.name).toBe('file');
expect(m.params['*']).toBe('docs/2024/report.pdf');`,
          },
          {
            name: 'a wildcard needs at least one segment',
            code: `const router = new Router();
router.add('/files/*', 'file');
expect(router.match('/files')).toBeNull();
expect(router.match('/files/a').params['*']).toBe('a');`,
          },
          {
            name: 'a literal beats a parameter whichever was added first',
            code: `const first = new Router();
first.add('/users/me', 'me');
first.add('/users/:id', 'user');
const second = new Router();
second.add('/users/:id', 'user');
second.add('/users/me', 'me');
expect(first.match('/users/me').name).toBe('me');
expect(second.match('/users/me').name).toBe('me');
expect(second.match('/users/7').name).toBe('user');`,
          },
          {
            name: 'a parameter beats a wildcard',
            code: `const router = new Router();
router.add('/docs/*', 'any');
router.add('/docs/:slug', 'page');
expect(router.match('/docs/intro').name).toBe('page');
expect(router.match('/docs/guides/setup').name).toBe('any');`,
          },
          {
            name: 'the earlier segment decides first',
            code: `const router = new Router();
router.add('/a/:x/c', 'param-first');
router.add('/a/b/*', 'literal-first');
// The second segment b is a literal in one route and a parameter in the other, so the literal route wins.
expect(router.match('/a/b/c').name).toBe('literal-first');
expect(router.match('/a/z/c').name).toBe('param-first');`,
          },
          {
            name: 'a dead end falls back to the next best route',
            code: `const router = new Router();
router.add('/a/b/d', 'deep');
router.add('/a/:x/c', 'other');
// Taking the literal b leads nowhere for /a/b/c, so the parameter route must still be tried.
expect(router.match('/a/b/c').name).toBe('other');
expect(router.match('/a/b/c').params).toEqual({ x: 'b' });
expect(router.match('/a/b/d').name).toBe('deep');`,
          },
          {
            name: 'parameters and a wildcard can be mixed',
            code: `const router = new Router();
router.add('/repos/:owner/blob/*', 'blob');
const m = router.match('/repos/ana/blob/src/index.ts');
expect(m.params).toEqual({ owner: 'ana', '*': 'src/index.ts' });`,
          },
        ],
      },
      {
        title: 'Read the query string',
        brief: [
          'Real URLs carry a query string. `match` now also returns `query`, an object of the decoded key and value pairs, always present and `{}` when there is none. The path part matches as before, so a question mark never leaks into a parameter. A key without a value is an empty string and a repeated key keeps its last value.',
        ],
        tests: [
          {
            name: 'parses the query into an object',
            code: `const router = new Router();
router.add('/search', 'search');
const m = router.match('/search?q=cats&page=2');
expect(m.name).toBe('search');
expect(m.query).toEqual({ q: 'cats', page: '2' });`,
          },
          {
            name: 'query is an empty object when there is none',
            code: `const router = new Router();
router.add('/search', 'search');
expect(router.match('/search').query).toEqual({});
expect(router.match('/search?').query).toEqual({});`,
          },
          {
            name: 'the question mark does not leak into a parameter',
            code: `const router = new Router();
router.add('/users/:id', 'user');
const m = router.match('/users/42?tab=posts');
expect(m.params).toEqual({ id: '42' });
expect(m.query).toEqual({ tab: 'posts' });`,
          },
          {
            name: 'a wildcard route keeps the query out of the capture',
            code: `const router = new Router();
router.add('/files/*', 'file');
const m = router.match('/files/a/b.txt?download=1');
expect(m.params['*']).toBe('a/b.txt');
expect(m.query).toEqual({ download: '1' });`,
          },
          {
            name: 'values are decoded',
            code: `const router = new Router();
router.add('/search', 'search');
const m = router.match('/search?q=hello%20world&tag=a%26b');
expect(m.query).toEqual({ q: 'hello world', tag: 'a&b' });`,
          },
          {
            name: 'a key without a value is an empty string',
            code: `const router = new Router();
router.add('/list', 'list');
expect(router.match('/list?debug&sort=asc').query).toEqual({ debug: '', sort: 'asc' });`,
          },
          {
            name: 'a repeated key keeps the last value',
            code: `const router = new Router();
router.add('/list', 'list');
expect(router.match('/list?tag=a&tag=b').query).toEqual({ tag: 'b' });`,
          },
          {
            name: 'an unknown path with a query is still null',
            code: `const router = new Router();
router.add('/search', 'search');
expect(router.match('/nope?q=1')).toBeNull();`,
          },
        ],
      },
    ],
    hints: [
      'Split both the pattern and the path on "/" and drop empty pieces, which handles the trailing slash and the root for free. Walk the segments of the pattern and compare them with the path.',
      'For many routes, build a trie: each node has literal children and one parameter child. At each segment try the literal child first, then the parameter child, and if that branch fails return and try the next. Store the parameter names with the route rather than the node, since two routes may name the same position differently.',
      'Part 2 adds a wildcard slot on a node that matches whatever segments are left, tried last. Part 3 is separate work: cut the path at the first "?", match the left side, parse the right side on "&" and "=", and decode each piece.',
    ],
  },
};

export default drill;
