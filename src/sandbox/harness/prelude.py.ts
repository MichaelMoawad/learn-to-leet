// Python source run by the Python harness (SPEC 4.4).
//
// PRELUDE_PY is exec'd into every fresh user namespace before the user's code, so solutions can
// use ListNode, TreeNode and the common typing names exactly as on LeetCode. The codecs live here
// too: decoding builds nodes with whatever `ListNode` / `TreeNode` the namespace holds (the user may
// paste their own), and encoding duck-types on the usual field names.
//
// HARNESS_PY defines the driver in the interpreter's globals, outside the user namespace. It talks
// to JS in JSON strings only, so no Python objects leak across the boundary.

export const PRELUDE_PY = String.raw`
from typing import *
import collections, heapq, math, bisect, itertools, functools, string
from collections import deque, defaultdict, Counter, OrderedDict


class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

    def __repr__(self):
        return f"ListNode({self.val})"


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

    def __repr__(self):
        return f"TreeNode({self.val})"


class Node:
    def __init__(self, val=0, neighbors=None):
        self.val = val
        self.neighbors = neighbors if neighbors is not None else []

    def __repr__(self):
        return f"Node({self.val})"


_LTL_MAX_NODES = 10000


def _ltl_list_from_json(values):
    head = None
    for v in reversed(values):
        head = ListNode(v, head)
    return head


def _ltl_list_to_json(head):
    out = []
    node = head
    while node is not None:
        if len(out) >= _LTL_MAX_NODES:
            raise ValueError("The returned linked list has more than 10,000 nodes. Is there a cycle?")
        if not hasattr(node, "val") or not hasattr(node, "next"):
            raise TypeError(f"Expected a ListNode but found {type(node).__name__}.")
        out.append(node.val)
        node = node.next
    return out


def _ltl_tree_from_json(values):
    if not values or values[0] is None:
        return None
    root = TreeNode(values[0])
    queue = collections.deque([root])
    i = 1
    while queue and i < len(values):
        node = queue.popleft()
        if i < len(values) and values[i] is not None:
            node.left = TreeNode(values[i])
            queue.append(node.left)
        i += 1
        if i < len(values) and values[i] is not None:
            node.right = TreeNode(values[i])
            queue.append(node.right)
        i += 1
    return root


def _ltl_tree_to_json(root):
    out = []
    queue = collections.deque([root])
    seen = 0
    while queue:
        node = queue.popleft()
        if node is None:
            out.append(None)
            continue
        seen += 1
        if seen > _LTL_MAX_NODES:
            raise ValueError("The returned tree has more than 10,000 nodes. Is there a cycle?")
        if not hasattr(node, "val"):
            raise TypeError(f"Expected a TreeNode but found {type(node).__name__}.")
        out.append(node.val)
        queue.append(getattr(node, "left", None))
        queue.append(getattr(node, "right", None))
    while out and out[-1] is None:
        out.pop()
    return out


def _ltl_cycle_from_json(value):
    nodes = [ListNode(v) for v in value["values"]]
    for a, b in zip(nodes, nodes[1:]):
        a.next = b
    pos = value["pos"]
    if pos >= 0 and nodes:
        if pos >= len(nodes):
            raise ValueError(f"pos {pos} is outside the list.")
        nodes[-1].next = nodes[pos]
    return nodes[0] if nodes else None


def _ltl_cycle_to_json(head):
    index = {}
    values = []
    node = head
    while node is not None:
        if id(node) in index:
            return {"values": values, "pos": index[id(node)]}
        if len(values) >= _LTL_MAX_NODES:
            raise ValueError("The returned linked list has more than 10,000 nodes.")
        if not hasattr(node, "val") or not hasattr(node, "next"):
            raise TypeError(f"Expected a ListNode but found {type(node).__name__}.")
        index[id(node)] = len(values)
        values.append(node.val)
        node = node.next
    return {"values": values, "pos": -1}


def _ltl_graph_from_json(adj, ctx):
    nodes = [Node(i + 1) for i in range(len(adj))]
    for i, ns in enumerate(adj):
        for v in ns:
            if not 1 <= v <= len(nodes):
                raise ValueError(f"Neighbor {v} is not a node in the graph.")
        nodes[i].neighbors = [nodes[v - 1] for v in ns]
    for n in nodes:
        ctx["graph"].add(id(n))
    ctx["keep"].extend(nodes)
    return nodes[0] if nodes else None


def _ltl_graph_to_json(node, ctx):
    if node is None:
        return []
    seen = {id(node)}
    order = []
    queue = collections.deque([node])
    while queue:
        n = queue.popleft()
        if not hasattr(n, "val"):
            raise TypeError(f"Expected a graph Node but found {type(n).__name__}.")
        if id(n) in ctx["graph"]:
            raise _LtlShapeError(f"The node with val {n.val} is one of the input nodes. Build new nodes so the copy shares nothing with the original.")
        if len(order) >= _LTL_MAX_NODES:
            raise ValueError("The returned graph has more than 10,000 nodes.")
        order.append(n)
        ns = getattr(n, "neighbors", None) or []
        for m in ns:
            if id(m) not in seen:
                seen.add(id(m))
                queue.append(m)
    out = [None] * len(order)
    for n in order:
        v = n.val
        if not isinstance(v, int) or isinstance(v, bool) or not 1 <= v <= len(order) or out[v - 1] is not None:
            raise _LtlShapeError(f"Expected the copy to hold nodes valued 1 to {len(order)} once each, but found val {v!r}.")
        out[v - 1] = [m.val for m in (getattr(n, "neighbors", None) or [])]
    return out


class _LtlShapeError(Exception):
    pass


def _ltl_tree_nodes(root, into):
    stack = [root]
    while stack:
        n = stack.pop()
        if n is None:
            continue
        into.add(id(n))
        stack.append(getattr(n, "left", None))
        stack.append(getattr(n, "right", None))


def _ltl_find_tree_node(root, val):
    stack = [root]
    while stack:
        n = stack.pop()
        if n is None:
            continue
        if n.val == val:
            return n
        stack.append(n.left)
        stack.append(n.right)
    return None
`;

export const HARNESS_PY = String.raw`
import sys, json, time, traceback


class _LtlOut:
    def __init__(self):
        self.parts = []
        self.size = 0
        self.cut = False

    def write(self, s):
        s = str(s)
        if not self.cut:
            room = _LTL_STDOUT_LIMIT - self.size
            if len(s) > room:
                self.parts.append(s[:room])
                self.size = _LTL_STDOUT_LIMIT
                self.cut = True
            else:
                self.parts.append(s)
                self.size += len(s)
        return len(s)

    def flush(self):
        pass

    def isatty(self):
        return False

    def value(self):
        return "".join(self.parts) + (_LTL_STDOUT_TRUNCATED if self.cut else "")


class _LtlEncodeError(Exception):
    pass


_ltl_state = {"ns": None, "fn": None}


def _ltl_error(e):
    text = str(e)
    out = {"message": type(e).__name__ + (": " + text if text else "")}
    line = None
    for frame in traceback.extract_tb(e.__traceback__):
        if frame.filename == "solution.py":
            line = frame.lineno
    if line is not None:
        out["line"] = line
    return out


def _ltl_short(v):
    try:
        r = repr(v)
    except Exception:
        r = "<" + type(v).__name__ + ">"
    return r if len(r) <= 60 else r[:57] + "..."


def _ltl_plain(v, root):
    if v is None or isinstance(v, (bool, int, str)):
        return v
    if isinstance(v, float):
        if v != v or v in (float("inf"), float("-inf")):
            raise _LtlEncodeError(_ltl_bad(root, v))
        return v
    if isinstance(v, (list, tuple)):
        return [_ltl_plain(x, root) for x in v]
    if isinstance(v, dict):
        out = {}
        for k, x in v.items():
            if not isinstance(k, (str, int, float, bool)) and k is not None:
                raise _LtlEncodeError(_ltl_bad(root, k))
            out[k] = _ltl_plain(x, root)
        return out
    raise _LtlEncodeError(_ltl_bad(root, v))


def _ltl_bad(root, culprit):
    msg = f"Your function returned {_ltl_short(root)} ({type(root).__name__}), which cannot be turned into JSON."
    if culprit is not root:
        msg += f" The problem is {_ltl_short(culprit)} ({type(culprit).__name__}) inside it."
    return msg


def _ltl_new_ctx():
    # "keep" holds input nodes alive so their ids stay unique for the identity checks.
    return {"graph": set(), "tree": set(), "trees": [], "keep": []}


def _ltl_decode(ns, value, kind, ctx):
    if kind == "linkedList":
        return ns["_ltl_list_from_json"](value)
    if kind == "tree":
        root = ns["_ltl_tree_from_json"](value)
        ctx["trees"].append(root)
        ctx["keep"].append(root)
        ns["_ltl_tree_nodes"](root, ctx["tree"])
        return root
    if kind == "cycleList":
        return ns["_ltl_cycle_from_json"](value)
    if kind == "linkedListArray":
        return [ns["_ltl_list_from_json"](v) for v in value]
    if kind == "graph":
        return ns["_ltl_graph_from_json"](value, ctx)
    if kind == "treeNodeRef":
        if value is None:
            return None
        root = ctx["trees"][0] if ctx["trees"] else None
        node = ns["_ltl_find_tree_node"](root, value)
        if node is None:
            raise _LtlEncodeError(f"No node with val {json.dumps(value)} in the tree.")
        return node
    return value


def _ltl_decode_args(ns, values, kinds, ctx):
    kind = lambda i: kinds[i] if i < len(kinds) else "json"
    out = [None] * len(values)
    for i, v in enumerate(values):
        if kind(i) != "treeNodeRef":
            out[i] = _ltl_decode(ns, v, kind(i), ctx)
    for i, v in enumerate(values):
        if kind(i) == "treeNodeRef":
            out[i] = _ltl_decode(ns, v, "treeNodeRef", ctx)
    return out


def _ltl_typed(ns, value, kind, ctx):
    if kind == "linkedList":
        return ns["_ltl_list_to_json"](value)
    if kind == "tree":
        return ns["_ltl_tree_to_json"](value)
    if kind == "cycleList":
        return ns["_ltl_cycle_to_json"](value)
    if kind == "linkedListArray":
        if not isinstance(value, (list, tuple)):
            raise _LtlEncodeError(f"Expected a list of linked lists but found {type(value).__name__}.")
        return [ns["_ltl_list_to_json"](h) for h in value]
    if kind == "graph":
        try:
            return ns["_ltl_graph_to_json"](value, ctx)
        except ns["_LtlShapeError"] as e:
            raise _LtlEncodeError(str(e))
    if kind == "treeNodeRef":
        if value is None:
            return None
        if not hasattr(value, "val"):
            raise _LtlEncodeError(f"Expected a TreeNode but found {type(value).__name__}.")
        if ctx["tree"] and id(value) not in ctx["tree"]:
            raise _LtlEncodeError("Return a node from the input tree, not a new TreeNode.")
        return value.val
    return value


def _ltl_encode(ns, value, kind, ctx=None):
    value = _ltl_typed(ns, value, kind, ctx if ctx is not None else _ltl_new_ctx())
    return json.dumps(_ltl_plain(value, value), allow_nan=False)


def _ltl_where(e, where):
    e.args = ((str(e) + f" ({where})") if str(e) else where,)
    return e


def _ltl_call(ns, fn, args, spec):
    kinds = spec["kinds"]
    design = spec.get("design")
    codec = spec.get("codec")
    if design:
        name = design["className"]
        ops, op_args = args[0], args[1]
        results = []
        inst = None
        for i, op in enumerate(ops):
            a = op_args[i] if i < len(op_args) else []
            if i == 0:
                try:
                    inst = fn(*a)
                except Exception as e:
                    raise _ltl_where(e, f"in {name}()")
                results.append(None)
                continue
            method = getattr(inst, op, None)
            if not callable(method):
                raise _LtlEncodeError(f"{name} has no method named \x60{op}\x60 (call {i + 1}).")
            try:
                results.append(method(*a))
            except Exception as e:
                raise _ltl_where(e, f"in call {i + 1}, {op}")
        return _ltl_encode(ns, results, "json")
    if codec:
        ctx = _ltl_new_ctx()
        name = codec["className"]
        value = _ltl_decode(ns, args[0], codec["valueType"], ctx)
        try:
            inst = fn()
        except Exception as e:
            raise _ltl_where(e, f"in {name}()")
        for m in (codec["encode"], codec["decode"]):
            if not callable(getattr(inst, m, None)):
                raise _LtlEncodeError(f"{name} has no method named \x60{m}\x60.")
        try:
            text = getattr(inst, codec["encode"])(value)
        except Exception as e:
            raise _ltl_where(e, f"in {codec['encode']}")
        if not isinstance(text, str):
            raise _LtlEncodeError(f"\x60{codec['encode']}\x60 must return a string, but it returned {_ltl_short(text)} ({type(text).__name__}).")
        try:
            back = getattr(inst, codec["decode"])(text)
        except Exception as e:
            raise _ltl_where(e, f"in {codec['decode']}")
        return _ltl_encode(ns, back, codec["valueType"])
    ctx = _ltl_new_ctx()
    decoded = _ltl_decode_args(ns, args, kinds, ctx)
    result = fn(*decoded)
    in_place = spec.get("inPlace")
    if in_place is not None:
        return _ltl_encode(ns, decoded[in_place], kinds[in_place] if in_place < len(kinds) else "json", ctx)
    return _ltl_encode(ns, result, spec["returns"], ctx)


def _ltl_compile(code, entry, is_class=False):
    ns = {"__name__": "__main__"}
    exec(_LTL_PRELUDE, ns)
    out = _LtlOut()
    saved = sys.stdout, sys.stderr
    sys.stdout = sys.stderr = out
    try:
        exec(compile(code, "solution.py", "exec"), ns)
    except SyntaxError as e:
        r = {"message": f"{type(e).__name__}: {e.msg}"}
        if e.lineno:
            r["line"] = e.lineno
        return json.dumps(r)
    except BaseException as e:
        return json.dumps(_ltl_error(e))
    finally:
        sys.stdout, sys.stderr = saved
    fn = ns.get(entry)
    if not callable(fn):
        what = "class" if is_class else "function"
        return json.dumps({"message": f"Define a {what} named \x60{entry}\x60."})
    _ltl_state["ns"] = ns
    _ltl_state["fn"] = fn
    return ""


def _ltl_test(args_json, spec_json):
    ns = _ltl_state["ns"]
    spec = json.loads(spec_json)
    args = json.loads(args_json)
    out = _LtlOut()
    saved = sys.stdout, sys.stderr
    sys.stdout = sys.stderr = out
    start = time.perf_counter()
    try:
        actual = _ltl_call(ns, _ltl_state["fn"], args, spec)
    except _LtlEncodeError as e:
        ms = (time.perf_counter() - start) * 1000
        sys.stdout, sys.stderr = saved
        return json.dumps({"ok": False, "error": {"message": str(e)}, "stdout": out.value(), "ms": ms})
    except BaseException as e:
        ms = (time.perf_counter() - start) * 1000
        sys.stdout, sys.stderr = saved
        return json.dumps({"ok": False, "error": _ltl_error(e), "stdout": out.value(), "ms": ms})
    ms = (time.perf_counter() - start) * 1000
    sys.stdout, sys.stderr = saved
    return json.dumps({"ok": True, "actualJson": actual, "stdout": out.value(), "ms": ms})
`;
