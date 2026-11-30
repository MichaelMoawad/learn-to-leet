// Practice harness modes in both languages: inPlace, design, codec, the new value types and the
// named validators (schema.ts, Challenge).
import { beforeAll, describe, expect, it } from 'vitest';
import type { Challenge, Json } from '../../src/content/schema';
import { buildRequest, type FromWorker } from '../../src/sandbox/protocol';
import { alienOrder, compareValues } from '../../src/sandbox/compare';
import { cycleListFromJson, cycleListToJson, graphFromJson, graphToJson, newContext, runJs } from '../../src/sandbox/harness/js';
import { runPython, type PyRuntime } from '../../src/sandbox/harness/python';

let py: PyRuntime;
beforeAll(async () => {
  const { loadPyodide } = await import('pyodide');
  py = (await loadPyodide({ stdout: () => {}, stderr: () => {} })) as unknown as PyRuntime;
}, 60000);

type Lang = 'python' | 'typescript';
type Spec = Partial<Pick<Challenge, 'params' | 'returns' | 'inPlace' | 'design' | 'codec'>> & { entry?: string };

function run(lang: Lang, code: string, spec: Spec, argsList: Json[][]) {
  const entry = spec.entry ?? 'f';
  const challenge: Challenge = {
    entry: { python: entry, typescript: entry },
    params: spec.params ?? [{ name: 'x', type: 'json' }],
    returns: spec.returns ?? 'json',
    inPlace: spec.inPlace,
    design: spec.design,
    codec: spec.codec,
    starter: { python: '', typescript: '' },
    solution: { python: '', typescript: '' },
    tests: argsList.map((args, i) => ({ name: `t${i}`, args, expected: null })),
    hints: [],
  };
  const msgs: FromWorker[] = [];
  const req = buildRequest(challenge, lang, code, 3);
  if (lang === 'python') runPython(py, req, (m) => msgs.push(m));
  else runJs(req, (m) => msgs.push(m));
  return msgs;
}

/** Each test's parsed result, or `{ error }` with the message. */
function outcomes(msgs: FromWorker[]): (Json | { error: string })[] {
  const ce = msgs.find((m) => m.type === 'compile-error');
  if (ce && ce.type === 'compile-error') throw new Error('compile-error: ' + ce.message);
  return msgs.flatMap((m) => (m.type !== 'test-end' ? [] : m.ok ? [JSON.parse(m.actualJson) as Json] : [{ error: m.error.message }]));
}

const code = {
  rotate: {
    python: 'def f(m):\n    m.reverse()\n    for i in range(len(m)):\n        for j in range(i):\n            m[i][j], m[j][i] = m[j][i], m[i][j]\n',
    typescript: 'function f(m: number[][]): void {\n  m.reverse();\n  for (let i = 0; i < m.length; i++) for (let j = 0; j < i; j++) [m[i][j], m[j][i]] = [m[j][i], m[i][j]];\n}\n',
  },
  reorderList: {
    python: 'def f(head):\n    nodes = []\n    while head:\n        nodes.append(head)\n        head = head.next\n    i, j = 0, len(nodes) - 1\n    while i < j:\n        nodes[i].next = nodes[j]\n        i += 1\n        if i == j:\n            break\n        nodes[j].next = nodes[i]\n        j -= 1\n    if nodes:\n        nodes[i].next = None\n',
    typescript: 'function f(head: ListNode | null): void {\n  const nodes: ListNode[] = [];\n  for (let n = head; n; n = n.next) nodes.push(n);\n  let i = 0, j = nodes.length - 1;\n  while (i < j) {\n    nodes[i].next = nodes[j]; i++;\n    if (i === j) break;\n    nodes[j].next = nodes[i]; j--;\n  }\n  if (nodes.length) nodes[i].next = null;\n}\n',
  },
  counter: {
    python: 'class Tally:\n    def __init__(self, start):\n        self.n = start\n    def add(self, k):\n        self.n += k\n    def get(self):\n        return self.n\n    def boom(self):\n        raise ValueError("bad")\n',
    typescript: 'class Tally {\n  n: number;\n  constructor(start: number) { this.n = start; }\n  add(k: number): void { this.n += k; }\n  get(): number { return this.n; }\n  boom(): number { throw new RangeError("bad"); }\n}\n',
  },
  codec: {
    python: 'class Codec:\n    def encode(self, strs):\n        return "".join(f"{len(s)}#{s}" for s in strs)\n    def decode(self, s):\n        out, i = [], 0\n        while i < len(s):\n            j = s.index("#", i)\n            n = int(s[i:j])\n            out.append(s[j + 1:j + 1 + n])\n            i = j + 1 + n\n        return out\n',
    typescript: 'class Codec {\n  encode(strs: string[]): string { return strs.map((s) => s.length + "#" + s).join(""); }\n  decode(s: string): string[] {\n    const out: string[] = [];\n    let i = 0;\n    while (i < s.length) { const j = s.indexOf("#", i); const n = Number(s.slice(i, j)); out.push(s.slice(j + 1, j + 1 + n)); i = j + 1 + n; }\n    return out;\n  }\n}\n',
  },
  codecNoString: {
    python: 'class Codec:\n    def encode(self, strs):\n        return strs\n    def decode(self, s):\n        return s\n',
    typescript: 'class Codec {\n  encode(strs: string[]): any { return strs; }\n  decode(s: any): string[] { return s; }\n}\n',
  },
  treeCodec: {
    python: 'class Codec:\n    def serialize(self, root):\n        out = []\n        def go(n):\n            if not n:\n                out.append("#")\n                return\n            out.append(str(n.val))\n            go(n.left)\n            go(n.right)\n        go(root)\n        return ",".join(out)\n    def deserialize(self, data):\n        it = iter(data.split(","))\n        def go():\n            v = next(it)\n            if v == "#":\n                return None\n            return TreeNode(int(v), go(), go())\n        return go()\n',
    typescript: 'class Codec {\n  serialize(root: TreeNode | null): string {\n    const out: string[] = [];\n    const go = (n: TreeNode | null) => { if (!n) { out.push("#"); return; } out.push(String(n.val)); go(n.left); go(n.right); };\n    go(root);\n    return out.join(",");\n  }\n  deserialize(data: string): TreeNode | null {\n    const parts = data.split(","); let i = 0;\n    const go = (): TreeNode | null => { const v = parts[i++]; return v === "#" ? null : new TreeNode(Number(v), go(), go()); };\n    return go();\n  }\n}\n',
  },
  hasCycle: {
    python: 'def f(head):\n    slow = fast = head\n    while fast and fast.next:\n        slow, fast = slow.next, fast.next.next\n        if slow is fast:\n            return True\n    return False\n',
    typescript: 'function f(head: ListNode | null): boolean {\n  let slow = head, fast = head;\n  while (fast && fast.next) { slow = slow!.next; fast = fast.next.next; if (slow === fast) return true; }\n  return false;\n}\n',
  },
  identity: { python: 'def f(x):\n    return x\n', typescript: 'function f(x: any) { return x; }\n' },
  sizes: {
    python: 'def f(lists):\n    out = []\n    for h in lists:\n        n = 0\n        while h:\n            n += 1\n            h = h.next\n        out.append(n)\n    return out\n',
    typescript: 'function f(lists: (ListNode | null)[]): number[] {\n  return lists.map((h) => { let n = 0; for (; h; h = h.next) n++; return n; });\n}\n',
  },
  clone: {
    python: 'def f(node):\n    if not node:\n        return None\n    copies = {}\n    def go(n):\n        if n in copies:\n            return copies[n]\n        c = Node(n.val)\n        copies[n] = c\n        c.neighbors = [go(m) for m in n.neighbors]\n        return c\n    return go(node)\n',
    typescript: 'function f(node: Node | null): Node | null {\n  if (!node) return null;\n  const copies = new Map<Node, Node>();\n  const go = (n: Node): Node => {\n    let c = copies.get(n);\n    if (c) return c;\n    c = new Node(n.val);\n    copies.set(n, c);\n    c.neighbors = n.neighbors.map(go);\n    return c;\n  };\n  return go(node);\n}\n',
  },
  shallow: {
    python: 'def f(node):\n    return node\n',
    typescript: 'function f(node: Node | null) { return node; }\n',
  },
  lca: {
    python: 'def f(root, p, q):\n    while root:\n        if p.val < root.val and q.val < root.val:\n            root = root.left\n        elif p.val > root.val and q.val > root.val:\n            root = root.right\n        else:\n            return root\n',
    typescript: 'function f(root: TreeNode | null, p: TreeNode, q: TreeNode): TreeNode | null {\n  while (root) {\n    if (p.val < root.val && q.val < root.val) root = root.left;\n    else if (p.val > root.val && q.val > root.val) root = root.right;\n    else return root;\n  }\n  return null;\n}\n',
  },
  newNode: {
    python: 'def f(root, p, q):\n    return TreeNode(p.val)\n',
    typescript: 'function f(root: TreeNode, p: TreeNode, q: TreeNode) { return new TreeNode(p.val); }\n',
  },
};

describe.each(['python', 'typescript'] as Lang[])('%s practice modes', (lang) => {
  it('inPlace judges the mutated matrix, not the return value', () => {
    const msgs = run(lang, code.rotate[lang], { params: [{ name: 'matrix', type: 'json' }], inPlace: 0 }, [[[[1, 2], [3, 4]]], [[[7]]]]);
    expect(outcomes(msgs)).toEqual([[[3, 1], [4, 2]], [[7]]]);
  });

  it('inPlace encodes a mutated linked list with its param type', () => {
    const msgs = run(lang, code.reorderList[lang], { params: [{ name: 'head', type: 'linkedList' }], inPlace: 0 }, [[[1, 2, 3, 4, 5]], [[]]]);
    expect(outcomes(msgs)).toEqual([[1, 5, 2, 4, 3], []]);
  });

  it('design runs the operations and collects results, null for the constructor and void calls', () => {
    const msgs = run(lang, code.counter[lang], { entry: 'Tally', design: { className: 'Tally' } }, [
      [['Tally', 'add', 'get', 'add', 'get'], [[5], [2], [], [-10], []]],
    ]);
    expect(outcomes(msgs)).toEqual([[null, null, 7, null, -3]]);
  });

  it('design names the call that threw and a missing method', () => {
    const [threw, missing] = outcomes(
      run(lang, code.counter[lang], { entry: 'Tally', design: { className: 'Tally' } }, [
        [['Tally', 'get', 'boom'], [[1], [], []]],
        [['Tally', 'nope'], [[1], []]],
      ]),
    );
    expect((threw as { error: string }).error).toMatch(/bad \(in call 3, boom\)/);
    expect((missing as { error: string }).error).toBe('Tally has no method named `nope` (call 2).');
  });

  it('design asks for the class when it is missing', () => {
    const msgs = run(lang, code.identity[lang], { entry: 'Tally', design: { className: 'Tally' } }, [[['Tally'], [[]]]]);
    const ce = msgs.find((m) => m.type === 'compile-error');
    expect(ce).toMatchObject({ message: 'Define a class named `Tally`.' });
  });

  it('codec round-trips a value through encode and decode', () => {
    const codec = { className: 'Codec', encode: 'encode', decode: 'decode', valueType: 'json' as const };
    const msgs = run(lang, code.codec[lang], { entry: 'Codec', codec, params: [{ name: 'strs', type: 'json' }] }, [[['a#b', '', '12#']], [[]]]);
    expect(outcomes(msgs)).toEqual([['a#b', '', '12#'], []]);
  });

  it('codec fails when encode does not return a string', () => {
    const codec = { className: 'Codec', encode: 'encode', decode: 'decode', valueType: 'json' as const };
    const [r] = outcomes(run(lang, code.codecNoString[lang], { entry: 'Codec', codec, params: [{ name: 'strs', type: 'json' }] }, [[['x']]]));
    expect((r as { error: string }).error).toMatch(/^`encode` must return a string, but it returned/);
  });

  it('codec round-trips a tree', () => {
    const codec = { className: 'Codec', encode: 'serialize', decode: 'deserialize', valueType: 'tree' as const };
    const msgs = run(lang, code.treeCodec[lang], { entry: 'Codec', codec, params: [{ name: 'root', type: 'tree' }], returns: 'tree' }, [[[1, 2, 3, null, null, 4, 5]], [[]]]);
    expect(outcomes(msgs)).toEqual([[1, 2, 3, null, null, 4, 5], []]);
  });

  it('cycleList links the tail back to pos, or not at all for -1', () => {
    const p = [{ name: 'head', type: 'cycleList' as const }];
    const msgs = run(lang, code.hasCycle[lang], { params: p }, [[{ values: [3, 1, 4], pos: 1 }], [{ values: [3, 1, 4], pos: -1 }], [{ values: [9], pos: 0 }], [{ values: [], pos: -1 }]]);
    expect(outcomes(msgs)).toEqual([true, false, true, false]);
  });

  it('cycleList encodes a returned list with its cycle', () => {
    const p = [{ name: 'head', type: 'cycleList' as const }];
    const msgs = run(lang, code.identity[lang], { params: p, returns: 'cycleList' }, [[{ values: [1, 2, 3], pos: 0 }], [{ values: [1, 2], pos: -1 }]]);
    expect(outcomes(msgs)).toEqual([{ values: [1, 2, 3], pos: 0 }, { values: [1, 2], pos: -1 }]);
  });

  it('linkedListArray decodes each list and encodes them back', () => {
    const p = [{ name: 'lists', type: 'linkedListArray' as const }];
    expect(outcomes(run(lang, code.sizes[lang], { params: p }, [[[[1, 2], [], [3]]], [[]]]))).toEqual([[2, 0, 1], []]);
    expect(outcomes(run(lang, code.identity[lang], { params: p, returns: 'linkedListArray' }, [[[[1, 2], [], [3]]]]))).toEqual([[[1, 2], [], [3]]]);
  });

  it('graph decodes an adjacency list and accepts a deep copy', () => {
    const p = [{ name: 'adjList', type: 'graph' as const }];
    const msgs = run(lang, code.clone[lang], { params: p, returns: 'graph' }, [[[[2, 3], [1, 3], [1, 2]]], [[[]]], [[]]]);
    expect(outcomes(msgs)).toEqual([[[2, 3], [1, 3], [1, 2]], [[]], []]);
  });

  it('graph rejects a result that reuses an input node', () => {
    const p = [{ name: 'adjList', type: 'graph' as const }];
    const [r] = outcomes(run(lang, code.shallow[lang], { params: p, returns: 'graph' }, [[[[2], [1]]]]));
    expect((r as { error: string }).error).toMatch(/one of the input nodes/);
  });

  it('treeNodeRef resolves values to nodes of the first tree and encodes a node as its val', () => {
    const p = [
      { name: 'root', type: 'tree' as const },
      { name: 'p', type: 'treeNodeRef' as const },
      { name: 'q', type: 'treeNodeRef' as const },
    ];
    const msgs = run(lang, code.lca[lang], { params: p, returns: 'treeNodeRef' }, [[[6, 2, 8, 0, 4, 7, 9], 2, 4], [[6, 2, 8, 0, 4, 7, 9], 0, 9]]);
    expect(outcomes(msgs)).toEqual([2, 6]);
  });

  it('treeNodeRef rejects a new node and a value that is not in the tree', () => {
    const p = [
      { name: 'root', type: 'tree' as const },
      { name: 'p', type: 'treeNodeRef' as const },
      { name: 'q', type: 'treeNodeRef' as const },
    ];
    const [fresh, missing] = outcomes(run(lang, code.newNode[lang], { params: p, returns: 'treeNodeRef' }, [[[2, 1, 3], 1, 3], [[2, 1, 3], 1, 8]]));
    expect((fresh as { error: string }).error).toBe('Return a node from the input tree, not a new TreeNode.');
    expect((missing as { error: string }).error).toBe('No node with val 8 in the tree.');
  });
});

describe('JS codecs for the new types', () => {
  it('cycle lists round-trip', () => {
    for (const v of [{ values: [1, 2, 3], pos: 2 }, { values: [5], pos: -1 }, { values: [], pos: -1 }]) {
      expect(cycleListToJson(cycleListFromJson(v))).toEqual(v);
    }
  });
  it('graphs round-trip and remember their input nodes', () => {
    const ctx = newContext();
    const node = graphFromJson([[2, 4], [1, 3], [2, 4], [1, 3]], ctx);
    expect(ctx.graphNodes.size).toBe(4);
    expect(graphToJson(node)).toEqual([[2, 4], [1, 3], [2, 4], [1, 3]]);
    expect(() => graphToJson(node, ctx)).toThrow(/input nodes/);
  });
});

describe('alienOrder validator', () => {
  const words = ['zx', 'zy', 'yz', 'yx'];
  it('accepts any order consistent with the words', () => {
    // x < y (zx, zy), z < y (zy, yz), z < x (yz, yx): z then x then y.
    expect(alienOrder('zxy', [words])).toBe(true);
    expect(alienOrder('xzy', [words])).toBe(false);
  });
  it('accepts free letters anywhere', () => {
    expect(alienOrder('abq', [['ab', 'aq']])).toBe(true);
    expect(alienOrder('bqa', [['ab', 'aq']])).toBe(true);
    expect(alienOrder('qab', [['ab', 'aq']])).toBe(false);
  });
  it('rejects missing, repeated and extra letters', () => {
    expect(alienOrder('zx', [words])).toBe(false);
    expect(alienOrder('zxyy', [words])).toBe(false);
    expect(alienOrder('zxyw', [words])).toBe(false);
    expect(alienOrder(3, [words])).toBe(false);
  });
  it('wants "" when no order exists', () => {
    expect(alienOrder('', [['ab', 'a']])).toBe(true);
    expect(alienOrder('ab', [['ab', 'a']])).toBe(false);
    expect(alienOrder('', [['a', 'b', 'a']])).toBe(true);
    expect(alienOrder('', [words])).toBe(false);
  });
  it('is reachable through compareValues with the test args', () => {
    expect(compareValues('zxy', 'anything', { validator: 'alienOrder' }, [words])).toBe(true);
    expect(compareValues('yxz', 'zxy', { validator: 'alienOrder' }, [words])).toBe(false);
  });
});
