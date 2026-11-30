// JS / TS harness (SPEC 4.4). Shared by workers/js.worker.ts and scripts/check-content.ts.
// Transpile with Sucrase, evaluate with new Function, call the entry once per test.
import { transform } from 'sucrase';
import type { Json, ValueType } from '../../content/schema';
import type { Emit, ErrorInfo, RunRequest } from '../protocol';
import { STDOUT_LIMIT, STDOUT_TRUNCATED } from '../protocol';

// ---------- prelude ----------

export class ListNode {
  val: Json;
  next: ListNode | null;
  constructor(val: Json = 0, next: ListNode | null = null) {
    this.val = val;
    this.next = next;
  }
}

export class TreeNode {
  val: Json;
  left: TreeNode | null;
  right: TreeNode | null;
  constructor(val: Json = 0, left: TreeNode | null = null, right: TreeNode | null = null) {
    this.val = val;
    this.left = left;
    this.right = right;
  }
}

/** LeetCode's graph `Node`. Injected into user code under the name `Node`. */
export class GraphNode {
  val: number;
  neighbors: GraphNode[];
  constructor(val = 0, neighbors: GraphNode[] = []) {
    this.val = val;
    this.neighbors = neighbors;
  }
}

const MAX_NODES = 10000;

class EncodeError extends Error {}

type NodeCtor<T> = new (val: Json) => T;
interface ListLike { val: unknown; next: unknown }
interface TreeLike { val: unknown; left?: unknown; right?: unknown }
interface GraphLike { val: unknown; neighbors?: unknown }
export interface Ctors { ListNode?: NodeCtor<ListNode>; TreeNode?: NodeCtor<TreeNode>; Node?: new (val: number) => GraphNode }

export function listFromJson(values: Json[], Ctor: NodeCtor<ListNode> = ListNode): ListNode | null {
  let head: ListNode | null = null;
  for (let i = values.length - 1; i >= 0; i--) {
    const node = new Ctor(values[i]);
    node.next = head;
    head = node;
  }
  return head;
}

export function listToJson(head: unknown): unknown[] {
  const out: unknown[] = [];
  let node = head as ListLike | null | undefined;
  while (node !== null && node !== undefined) {
    if (out.length >= MAX_NODES) throw new EncodeError('The returned linked list has more than 10,000 nodes. Is there a cycle?');
    if (typeof node !== 'object' || !('val' in node)) throw new EncodeError(`Expected a ListNode but found ${describe(node)}.`);
    out.push(node.val);
    node = node.next as ListLike | null | undefined;
  }
  return out;
}

export function treeFromJson(values: Json[], Ctor: NodeCtor<TreeNode> = TreeNode): TreeNode | null {
  if (values.length === 0 || values[0] === null) return null;
  const root = new Ctor(values[0]);
  const queue: TreeNode[] = [root];
  let i = 1;
  for (let q = 0; q < queue.length && i < values.length; q++) {
    const node = queue[q];
    if (i < values.length && values[i] !== null) queue.push((node.left = new Ctor(values[i])));
    i++;
    if (i < values.length && values[i] !== null) queue.push((node.right = new Ctor(values[i])));
    i++;
  }
  return root;
}

export function treeToJson(root: unknown): unknown[] {
  const out: unknown[] = [];
  const queue: unknown[] = [root];
  let seen = 0;
  for (let q = 0; q < queue.length; q++) {
    const node = queue[q] as TreeLike | null | undefined;
    if (node === null || node === undefined) {
      out.push(null);
      continue;
    }
    if (++seen > MAX_NODES) throw new EncodeError('The returned tree has more than 10,000 nodes. Is there a cycle?');
    if (typeof node !== 'object' || !('val' in node)) throw new EncodeError(`Expected a TreeNode but found ${describe(node)}.`);
    out.push(node.val);
    queue.push(node.left ?? null, node.right ?? null);
  }
  while (out.length && out[out.length - 1] === null) out.pop();
  return out;
}

/** Per-test state the codecs share: input graph nodes and input tree nodes, for identity checks. */
export interface DecodeContext {
  graphNodes: Set<unknown>;
  treeNodes: Set<unknown>;
  trees: (TreeNode | null)[]; // decoded 'tree' params, in param order
}
export const newContext = (): DecodeContext => ({ graphNodes: new Set(), treeNodes: new Set(), trees: [] });

export function cycleListFromJson(value: { values: Json[]; pos: number }, Ctor: NodeCtor<ListNode> = ListNode): ListNode | null {
  const nodes = value.values.map((v) => new Ctor(v));
  nodes.forEach((n, i) => (n.next = nodes[i + 1] ?? null));
  if (value.pos >= 0 && nodes.length) {
    if (value.pos >= nodes.length) throw new EncodeError(`pos ${value.pos} is outside the list.`);
    nodes[nodes.length - 1].next = nodes[value.pos];
  }
  return nodes[0] ?? null;
}

export function cycleListToJson(head: unknown): { values: unknown[]; pos: number } {
  const index = new Map<unknown, number>();
  const values: unknown[] = [];
  let node = head as ListLike | null | undefined;
  while (node !== null && node !== undefined) {
    const seen = index.get(node);
    if (seen !== undefined) return { values, pos: seen };
    if (values.length >= MAX_NODES) throw new EncodeError('The returned linked list has more than 10,000 nodes.');
    if (typeof node !== 'object' || !('val' in node)) throw new EncodeError(`Expected a ListNode but found ${describe(node)}.`);
    index.set(node, values.length);
    values.push(node.val);
    node = node.next as ListLike | null | undefined;
  }
  return { values, pos: -1 };
}

/** Adjacency list (node i has val i + 1) to graph nodes. Returns node 1, or null for []. */
export function graphFromJson(adj: number[][], ctx?: DecodeContext, Ctor: new (val: number) => GraphNode = GraphNode): GraphNode | null {
  const nodes = adj.map((_, i) => new Ctor(i + 1));
  adj.forEach((ns, i) => {
    nodes[i].neighbors = ns.map((v) => {
      const n = nodes[v - 1];
      if (!n) throw new EncodeError(`Neighbor ${v} is not a node in the graph.`);
      return n;
    });
  });
  nodes.forEach((n) => ctx?.graphNodes.add(n));
  return nodes[0] ?? null;
}

/** Graph reachable from `node` to an adjacency list. Fails if any node came from the input. */
export function graphToJson(node: unknown, ctx?: DecodeContext): number[][] {
  if (node === null || node === undefined) return [];
  const seen = new Set<unknown>([node]);
  const order: GraphLike[] = [];
  const queue: unknown[] = [node];
  for (let q = 0; q < queue.length; q++) {
    const n = queue[q] as GraphLike;
    if (typeof n !== 'object' || n === null || !('val' in n)) throw new EncodeError(`Expected a graph Node but found ${describe(n)}.`);
    if (ctx?.graphNodes.has(n)) {
      throw new EncodeError(`The node with val ${String(n.val)} is one of the input nodes. Build new nodes so the copy shares nothing with the original.`);
    }
    if (order.length >= MAX_NODES) throw new EncodeError('The returned graph has more than 10,000 nodes.');
    order.push(n);
    const ns = n.neighbors ?? [];
    if (!Array.isArray(ns)) throw new EncodeError(`Node ${String(n.val)} has neighbors that are not an array.`);
    for (const m of ns) {
      if (!seen.has(m)) {
        seen.add(m);
        queue.push(m);
      }
    }
  }
  const out: number[][] = new Array(order.length);
  for (const n of order) {
    const v = n.val;
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 1 || v > order.length || out[v - 1]) {
      throw new EncodeError(`Expected the copy to hold nodes valued 1 to ${order.length} once each, but found val ${describe(v)}.`);
    }
    out[v - 1] = ((n.neighbors ?? []) as GraphLike[]).map((m) => m.val as number);
  }
  return out;
}

function collectTree(root: TreeNode | null, into: Set<unknown>): void {
  const stack: (TreeNode | null)[] = [root];
  while (stack.length) {
    const n = stack.pop();
    if (!n) continue;
    into.add(n);
    stack.push(n.left, n.right);
  }
}

function findTreeNode(root: TreeNode | null, val: Json): TreeNode | null {
  const stack: (TreeNode | null)[] = [root];
  while (stack.length) {
    const n = stack.pop();
    if (!n) continue;
    if (n.val === val) return n;
    stack.push(n.left, n.right);
  }
  return null;
}

export function decodeArg(value: Json, type: ValueType, ctors?: Ctors, ctx: DecodeContext = newContext()): unknown {
  const fresh = JSON.parse(JSON.stringify(value)) as Json;
  switch (type) {
    case 'linkedList':
      return listFromJson(fresh as Json[], ctors?.ListNode);
    case 'tree': {
      const root = treeFromJson(fresh as Json[], ctors?.TreeNode);
      ctx.trees.push(root);
      collectTree(root, ctx.treeNodes);
      return root;
    }
    case 'cycleList':
      return cycleListFromJson(fresh as { values: Json[]; pos: number }, ctors?.ListNode);
    case 'linkedListArray':
      return (fresh as Json[][]).map((xs) => listFromJson(xs, ctors?.ListNode));
    case 'graph':
      return graphFromJson(fresh as number[][], ctx, ctors?.Node);
    case 'treeNodeRef': {
      if (fresh === null) return null;
      const node = findTreeNode(ctx.trees[0] ?? null, fresh);
      if (!node) throw new EncodeError(`No node with val ${JSON.stringify(fresh)} in the tree.`);
      return node;
    }
    default:
      return fresh;
  }
}

/** Decode every arg. Node references resolve last, against the first tree param. */
export function decodeArgs(values: Json[], params: { type: ValueType }[], ctors?: Ctors, ctx: DecodeContext = newContext()): unknown[] {
  const kind = (i: number) => params[i]?.type ?? 'json';
  const out: unknown[] = new Array(values.length);
  values.forEach((v, i) => {
    if (kind(i) !== 'treeNodeRef') out[i] = decodeArg(v, kind(i), ctors, ctx);
  });
  values.forEach((v, i) => {
    if (kind(i) === 'treeNodeRef') out[i] = decodeArg(v, 'treeNodeRef', ctors, ctx);
  });
  return out;
}

// ---------- encoding ----------

function describe(v: unknown): string {
  if (v === undefined) return 'undefined';
  if (v === null) return 'null';
  if (typeof v === 'number') return String(v);
  if (typeof v === 'bigint') return `a BigInt (${v}n)`;
  if (typeof v === 'function') return 'a function';
  if (typeof v === 'symbol') return 'a Symbol';
  if (typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return 'an array';
  if (v instanceof Map) return `a Map with ${v.size} entries`;
  if (v instanceof Set) return `a Set with ${v.size} items`;
  if (v instanceof Promise) return 'a Promise (the function must not be async)';
  const name = (Object.getPrototypeOf(v) as { constructor?: { name?: string } } | null)?.constructor?.name;
  return name && name !== 'Object' ? `a ${name} object` : 'an object';
}

function toJson(v: unknown, root: unknown, depth = 0): Json {
  const bad = () => {
    let msg = `Your function returned ${describe(root)}, which cannot be turned into JSON.`;
    if (v !== root) msg += ` The problem is ${describe(v)} inside it.`;
    if (root instanceof Set || root instanceof Map) msg += ' Convert it to an array first.';
    return new EncodeError(msg);
  };
  if (depth > 1000) throw new EncodeError('The returned value is nested more than 1,000 levels deep.');
  if (v === null || typeof v === 'string' || typeof v === 'boolean') return v;
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) throw bad();
    return v;
  }
  if (Array.isArray(v)) return v.map((x) => toJson(x, root, depth + 1));
  if (ArrayBuffer.isView(v) && !(v instanceof DataView)) {
    return Array.from(v as unknown as ArrayLike<number>, (x) => toJson(x, root, depth + 1));
  }
  if (typeof v === 'object') {
    const proto = Object.getPrototypeOf(v);
    if (proto !== Object.prototype && proto !== null) throw bad();
    const out: { [k: string]: Json } = {};
    for (const [k, x] of Object.entries(v)) out[k] = toJson(x, root, depth + 1);
    return out;
  }
  throw bad();
}

/** A returned value in its type's JSON form, before the plain-JSON check. */
function toTyped(value: unknown, type: ValueType, ctx?: DecodeContext): unknown {
  switch (type) {
    case 'linkedList':
      return listToJson(value);
    case 'tree':
      return treeToJson(value);
    case 'cycleList':
      return cycleListToJson(value);
    case 'linkedListArray':
      if (!Array.isArray(value)) throw new EncodeError(`Expected an array of linked lists but found ${describe(value)}.`);
      return value.map((h) => listToJson(h));
    case 'graph':
      return graphToJson(value, ctx);
    case 'treeNodeRef': {
      if (value === null) return null;
      if (typeof value !== 'object' || !('val' in value)) throw new EncodeError(`Expected a TreeNode but found ${describe(value)}.`);
      if (ctx && ctx.treeNodes.size && !ctx.treeNodes.has(value)) throw new EncodeError('Return a node from the input tree, not a new TreeNode.');
      return (value as TreeLike).val;
    }
    default:
      return value;
  }
}

export function encodeResult(value: unknown, returns: ValueType, ctx?: DecodeContext): string {
  if (value === undefined) throw new EncodeError('Your function returned undefined.');
  const v = toTyped(value, returns, ctx);
  return JSON.stringify(toJson(v, v));
}

// ---------- console shim ----------

function format(v: unknown, depth = 0): string {
  if (typeof v === 'string') return depth ? JSON.stringify(v) : v;
  if (typeof v === 'number' || typeof v === 'boolean' || v === null || v === undefined) return String(v);
  if (typeof v === 'bigint') return `${v}n`;
  if (typeof v === 'function') return `[Function ${v.name || 'anonymous'}]`;
  if (typeof v === 'symbol') return v.toString();
  if (depth > 3) return Array.isArray(v) ? '[Array]' : '[Object]';
  if (Array.isArray(v)) return '[' + v.map((x) => format(x, depth + 1)).join(', ') + ']';
  if (v instanceof Map) return `Map(${v.size}) {` + [...v].map(([k, x]) => `${format(k, depth + 1)} => ${format(x, depth + 1)}`).join(', ') + '}';
  if (v instanceof Set) return `Set(${v.size}) {` + [...v].map((x) => format(x, depth + 1)).join(', ') + '}';
  if (v instanceof Error) return `${v.name}: ${v.message}`;
  const name = (Object.getPrototypeOf(v) as { constructor?: { name?: string } } | null)?.constructor?.name;
  const body = '{ ' + Object.entries(v as object).map(([k, x]) => `${k}: ${format(x, depth + 1)}`).join(', ') + ' }';
  return name && name !== 'Object' ? `${name} ${body}` : body;
}

class Capture {
  private parts: string[] = [];
  private size = 0;
  private cut = false;
  write(line: string) {
    if (this.cut) return;
    const room = STDOUT_LIMIT - this.size;
    if (line.length > room) {
      this.parts.push(line.slice(0, room));
      this.size = STDOUT_LIMIT;
      this.cut = true;
    } else {
      this.parts.push(line);
      this.size += line.length;
    }
  }
  value() {
    return this.parts.join('') + (this.cut ? STDOUT_TRUNCATED : '');
  }
}

function makeConsole(target: () => Capture) {
  const log = (...args: unknown[]) => target().write(args.map((a) => format(a)).join(' ') + '\n');
  return { log, info: log, warn: log, error: log, debug: log, trace: log, table: log, dir: log };
}

// ---------- errors and line numbers ----------

const SOURCE_URL = 'solution.js';
let lineOffset: number | null = null;

/** How many lines new Function puts before the body. Measured once, so it holds in any engine. */
function bodyLineOffset(): number {
  if (lineOffset !== null) return lineOffset;
  lineOffset = 2;
  try {
    new Function('a', 'b', 'throw new Error("probe")\n//# sourceURL=ltl-probe.js')();
  } catch (e) {
    const m = /ltl-probe\.js:(\d+)/.exec(String((e as Error).stack));
    if (m) lineOffset = Number(m[1]) - 1;
  }
  return lineOffset;
}

function errorInfo(e: unknown): ErrorInfo {
  if (!(e instanceof Error)) return { message: `Uncaught ${describe(e)}` };
  const info: ErrorInfo = { message: e.message ? `${e.name}: ${e.message}` : e.name };
  const m = new RegExp(`${SOURCE_URL.replace('.', '\\.')}:(\\d+)`).exec(String(e.stack));
  if (m) {
    const line = Number(m[1]) - bodyLineOffset();
    if (line >= 1) info.line = line;
  }
  return info;
}

const IDENT = /^[A-Za-z_$][\w$]*$/;
const declares = (code: string, name: string) => new RegExp(`\\b(class|function|const|let|var)\\s+${name}\\b`).test(code);

// ---------- run ----------

export function runJs(req: RunRequest, emit: Emit, now: () => number = () => performance.now()): void {
  const { runId, entry } = req;
  const compileError = (err: ErrorInfo) => emit({ type: 'compile-error', runId, message: err.message, line: err.line });

  if (!IDENT.test(entry)) return compileError({ message: `Invalid entry name "${entry}".` });

  let js: string;
  try {
    js = transform(req.code, { transforms: ['typescript', 'imports'] }).code;
  } catch (e) {
    const err = e as Error & { loc?: { line: number } };
    return compileError({ message: `SyntaxError: ${err.message.replace(/\s*\(\d+:\d+\)$/, '')}`, line: err.loc?.line });
  }

  // Provide ListNode, TreeNode and Node unless the user declares their own (a duplicate would be a SyntaxError).
  const builtins: [string, unknown][] = [
    ['ListNode', ListNode],
    ['TreeNode', TreeNode],
    ['Node', GraphNode],
  ];
  const injected = builtins.filter(([n]) => !declares(req.code, n));

  let current = new Capture();
  const shim = makeConsole(() => current);
  const exportsObj: Record<string, unknown> = {};
  let fn: unknown;
  // If the user declared their own node classes, inputs are built with them.
  const ctors: Ctors = {};
  try {
    const pick = (n: string) => `${n}: typeof ${n} !== "undefined" ? ${n} : exports.${n}`;
    const factory = new Function(
      'exports',
      'console',
      ...injected.map(([n]) => n),
      `${js}\n;return { fn: typeof ${entry} !== "undefined" ? ${entry} : exports.${entry}, ` +
        `${pick('ListNode')}, ${pick('TreeNode')}, ${pick('Node')} };\n//# sourceURL=${SOURCE_URL}`,
    );
    const out = factory(exportsObj, shim, ...injected.map(([, v]) => v)) as { fn: unknown; ListNode: unknown; TreeNode: unknown; Node: unknown };
    fn = out.fn;
    if (typeof out.ListNode === 'function') ctors.ListNode = out.ListNode as NodeCtor<ListNode>;
    if (typeof out.TreeNode === 'function') ctors.TreeNode = out.TreeNode as NodeCtor<TreeNode>;
    if (typeof out.Node === 'function') ctors.Node = out.Node as new (val: number) => GraphNode;
  } catch (e) {
    return compileError(errorInfo(e));
  }
  const isClass = !!(req.design || req.codec);
  if (typeof fn !== 'function') return compileError({ message: isClass ? `Define a class named \`${entry}\`.` : `Define a function named \`${entry}\`.` });

  const call = makeCall(fn, req, ctors);

  req.tests.forEach((t, index) => {
    emit({ type: 'test-start', runId, index });
    current = new Capture();
    const start = now();
    let actualJson: string;
    try {
      actualJson = call(t.args);
    } catch (e) {
      const ms = round(now() - start);
      const error = e instanceof EncodeError ? { message: e.message } : errorInfo(e);
      emit({ type: 'test-end', runId, index, ok: false, error, stdout: current.value(), ms });
      return;
    }
    emit({ type: 'test-end', runId, index, ok: true, actualJson, stdout: current.value(), ms: round(now() - start) });
  });
  emit({ type: 'done', runId });
}

/** Adds which operation failed to an error thrown inside a design or codec call. */
function annotate(e: unknown, where: string): unknown {
  if (e instanceof EncodeError) return e;
  if (e instanceof Error) {
    e.message = e.message ? `${e.message} (${where})` : where;
    return e;
  }
  return e;
}

/** One test's call for the request's mode, returning the JSON to judge. Errors throw. */
function makeCall(fn: unknown, req: RunRequest, ctors: Ctors): (args: Json[]) => string {
  const params = req.params;

  if (req.design) {
    const Cls = fn as new (...a: unknown[]) => Record<string, unknown>;
    const name = req.design.className;
    return (args) => {
      const [ops, opArgs] = JSON.parse(JSON.stringify(args)) as [string[], Json[][]];
      const results: unknown[] = [];
      let inst: Record<string, unknown> | undefined;
      ops.forEach((op, i) => {
        const a = opArgs[i] ?? [];
        if (i === 0) {
          try {
            inst = new Cls(...a);
          } catch (e) {
            throw annotate(e, `in new ${name}()`);
          }
          results.push(null);
          return;
        }
        const method = inst![op];
        if (typeof method !== 'function') throw new EncodeError(`${name} has no method named \`${op}\` (call ${i + 1}).`);
        let r: unknown;
        try {
          r = (method as (...x: unknown[]) => unknown).apply(inst, a);
        } catch (e) {
          throw annotate(e, `in call ${i + 1}, ${op}`);
        }
        results.push(r === undefined ? null : r);
      });
      return encodeResult(results, 'json');
    };
  }

  if (req.codec) {
    const { encode, decode, valueType, className } = req.codec;
    const Cls = fn as new () => Record<string, unknown>;
    return (args) => {
      const ctx = newContext();
      const value = decodeArg(args[0], valueType, ctors, ctx);
      let inst: Record<string, unknown>;
      try {
        inst = new Cls();
      } catch (e) {
        throw annotate(e, `in new ${className}()`);
      }
      for (const m of [encode, decode]) {
        if (typeof inst[m] !== 'function') throw new EncodeError(`${className} has no method named \`${m}\`.`);
      }
      let text: unknown;
      try {
        text = (inst[encode] as (v: unknown) => unknown).call(inst, value);
      } catch (e) {
        throw annotate(e, `in ${encode}`);
      }
      if (typeof text !== 'string') throw new EncodeError(`\`${encode}\` must return a string, but it returned ${describe(text)}.`);
      let back: unknown;
      try {
        back = (inst[decode] as (s: string) => unknown).call(inst, text);
      } catch (e) {
        throw annotate(e, `in ${decode}`);
      }
      if (back === undefined) throw new EncodeError(`\`${decode}\` returned undefined.`);
      return encodeResult(back, valueType);
    };
  }

  const f = fn as (...args: unknown[]) => unknown;
  return (raw) => {
    const ctx = newContext();
    const args = decodeArgs(raw, params, ctors, ctx);
    const result = f(...args);
    if (req.inPlace !== undefined) {
      const i = req.inPlace;
      return encodeResult(args[i], params[i]?.type ?? 'json', ctx);
    }
    return encodeResult(result, req.returns, ctx);
  };
}

const round = (ms: number) => Math.round(ms * 100) / 100;
