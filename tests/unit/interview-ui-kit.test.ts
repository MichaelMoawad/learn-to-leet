import { describe, expect, it } from 'vitest';
import { Window } from 'happy-dom';
import { createDom, guardLoops } from '../../src/interview/ui/kit.js';
import { runUiTestNode } from '../../src/interview/ui/check';
import type { UiFiles } from '../../src/content/interview-schema';

const page = (html: string, js = '', css = ''): UiFiles => ({ html, css, js });

/** Runs a test body in a fresh page and returns the outcome. */
const run = (files: UiFiles, code: string, opts: { timeoutMs?: number; clock?: 'fake' | 'real'; setup?: string } = {}) =>
  runUiTestNode(files, opts, { code });

function domFor(html: string) {
  const win = new Window();
  win.document.body.innerHTML = html;
  return { win, dom: createDom(win), doc: win.document };
}

describe('roles and accessible names', () => {
  it('knows implicit roles of common elements', () => {
    const { dom, doc } = domFor(`
      <button id="b">Go</button><a id="a1" href="/x">Link</a><a id="a2">Not a link</a>
      <input id="t"><input id="c" type="checkbox"><input id="r" type="radio"><input id="n" type="number">
      <input id="s" type="search"><input id="sub" type="submit"><textarea id="ta"></textarea>
      <select id="sel"><option id="o">A</option></select><select id="multi" multiple></select>
      <h2 id="h">Title</h2><ul id="ul"><li id="li">x</li></ul><nav id="nav"></nav><img id="img" alt="Logo"><img id="deco" alt="">
      <div id="custom" role="tab switch">x</div><dialog id="dlg"></dialog><progress id="p"></progress>`);
    const role = (id: string) => dom.roleOf(doc.getElementById(id) as unknown as Element);
    expect(role('b')).toBe('button');
    expect(role('a1')).toBe('link');
    expect(role('a2')).toBe(null);
    expect(role('t')).toBe('textbox');
    expect(role('c')).toBe('checkbox');
    expect(role('r')).toBe('radio');
    expect(role('n')).toBe('spinbutton');
    expect(role('s')).toBe('searchbox');
    expect(role('sub')).toBe('button');
    expect(role('ta')).toBe('textbox');
    expect(role('sel')).toBe('combobox');
    expect(role('multi')).toBe('listbox');
    expect(role('o')).toBe('option');
    expect(role('h')).toBe('heading');
    expect(role('ul')).toBe('list');
    expect(role('li')).toBe('listitem');
    expect(role('nav')).toBe('navigation');
    expect(role('img')).toBe('img');
    expect(role('deco')).toBe('presentation');
    expect(role('custom')).toBe('tab');
    expect(role('dlg')).toBe('dialog');
    expect(role('p')).toBe('progressbar');
  });

  it('computes names from aria-label, aria-labelledby, labels and content', () => {
    const { dom, doc } = domFor(`
      <span id="l1">First</span><span id="l2">name</span>
      <input id="a" aria-labelledby="l1 l2" aria-label="ignored">
      <input id="b" aria-label="Email">
      <label for="c">Phone</label><input id="c">
      <label>City <input id="d"></label>
      <button id="e"><img alt="Close"> <span aria-hidden="true">x</span> dialog</button>
      <button id="f" aria-label="3 stars">★</button>
      <input id="g" type="submit" value="Send">
      <input id="h" placeholder="Search recipes">`);
    const name = (id: string) => dom.accessibleName(doc.getElementById(id) as unknown as Element);
    expect(name('a')).toBe('First name');
    expect(name('b')).toBe('Email');
    expect(name('c')).toBe('Phone');
    expect(name('d')).toBe('City');
    expect(name('e')).toBe('Close dialog');
    expect(name('f')).toBe('3 stars');
    expect(name('g')).toBe('Send');
    expect(name('h')).toBe('Search recipes');
  });

  it('finds by role, name and state, skipping hidden elements', async () => {
    const files = page(`
      <button>Save</button><button aria-pressed="true">Bold</button>
      <div hidden><button>Ghost</button></div><button style="display:none">Gone</button>
      <div role="radio" aria-checked="true" aria-label="On"></div><div role="radio" aria-checked="false" aria-label="Off"></div>
      <label for="q">Query</label><input id="q"><p>Total: <b>3</b> items</p>`);
    const r = await run(
      files,
      `expect(getAllByRole('button')).toHaveLength(2);
       expect(getByRole('button', { pressed: true }).textContent).toBe('Bold');
       expect(getByRole('radio', { checked: true }).getAttribute('aria-label')).toBe('On');
       expect(getByRole('button', { name: /sav/i }).textContent).toBe('Save');
       expect(queryByRole('button', { name: 'Ghost' })).toBe(null);
       expect(getByLabelText('Query')).toBe($('#q'));
       expect(getByText('Total: 3 items').localName).toBe('p');
       expect(getByText('3').localName).toBe('b');`,
    );
    expect(r).toMatchObject({ ok: true });
  });

  it('explains a role query that finds nothing or too much', async () => {
    const files = page('<button>Cancel</button><button>OK</button>');
    expect((await run(files, `getByRole('button', { name: 'Save' })`)).message).toBe(
      'Could not find an element with role "button" and name "Save". Elements with role "button": "Cancel", "OK".',
    );
    expect((await run(files, `getByRole('button')`)).message).toBe(
      'Found 2 elements with role "button". Pass { name } to pick one, or use getAllByRole.',
    );
    expect((await run(files, `getByRole('tab')`)).message).toBe('Could not find an element with role "tab". Nothing on the page has role "tab".');
  });
});

describe('event helpers', () => {
  const recorder = `window.events = [];
    const log = (e) => events.push(e.type + (e.key ? ':' + e.key : ''));
    for (const t of ['pointerdown', 'mousedown', 'focus', 'pointerup', 'mouseup', 'click', 'keydown', 'keyup', 'input', 'submit', 'change']) {
      document.addEventListener(t, log, true);
    }`;

  it('click fires the pointer and mouse sequence, focusing on mousedown', async () => {
    const r = await run(
      page('<button id="b">Go</button>', recorder),
      `await click($('#b'));
       expect(events).toEqual(['pointerdown', 'mousedown', 'focus', 'pointerup', 'mouseup', 'click']);
       expect(document.activeElement).toBe($('#b'));`,
    );
    expect(r).toMatchObject({ ok: true });
  });

  it('click does nothing on a disabled button', async () => {
    const r = await run(page('<button id="b" disabled>Go</button>', 'let n = 0; document.getElementById("b").addEventListener("click", () => n++);'), `await click($('#b')); expect(n).toBe(0);`);
    expect(r).toMatchObject({ ok: true });
  });

  it('type fires key and input events per character and respects preventDefault', async () => {
    const js = `window.inputs = 0;
      const box = document.getElementById('t');
      box.addEventListener('input', () => inputs++);
      box.addEventListener('keydown', (e) => { if (e.key === 'x') e.preventDefault(); });`;
    const r = await run(
      page('<input id="t">', js),
      `await type($('#t'), 'axbc');
       expect($('#t').value).toBe('abc');
       expect(inputs).toBe(3);
       await clear($('#t'));
       expect($('#t').value).toBe('');
       expect(inputs).toBe(4);`,
    );
    expect(r).toMatchObject({ ok: true });
  });

  it('press targets the active element and runs keyboard defaults', async () => {
    const js = `${recorder}
      window.clicks = 0;
      document.getElementById('b').addEventListener('click', () => clicks++);
      document.querySelector('form').addEventListener('submit', (e) => e.preventDefault());`;
    const r = await run(
      page('<button id="b">Go</button><form><input id="t"><button id="s">Send</button></form><a href="#x" id="l">x</a>', js),
      `await focus($('#b'));
       events.length = 0;
       await press('Enter');
       expect(events).toEqual(['keydown:Enter', 'click', 'keyup:Enter']);
       await press(' ');
       expect(clicks).toBe(2);
       await press('Tab');
       expect(document.activeElement).toBe($('#t'));
       await press('Shift+Tab');
       expect(document.activeElement).toBe($('#b'));
       events.length = 0;
       await press('Enter', $('#t'));
       expect(events).toContain('submit');`,
    );
    expect(r).toMatchObject({ ok: true });
  });

  it('hover and unhover fire enter and leave on the way in and out', async () => {
    const js = `window.seen = [];
      const g = document.getElementById('g');
      g.addEventListener('mouseenter', () => seen.push('enter g'));
      g.addEventListener('mouseleave', () => seen.push('leave g'));
      g.addEventListener('mouseover', (e) => seen.push('over ' + e.target.id));`;
    const r = await run(
      page('<div id="g"><span id="a">a</span><span id="b">b</span></div>', js),
      `await hover($('#a'));
       await hover($('#b'));
       await unhover($('#g'));
       expect(seen).toEqual(['over a', 'enter g', 'over b', 'leave g']);`,
    );
    expect(r).toMatchObject({ ok: true });
  });
});

describe('fake clock in the page', () => {
  it('runs timers by due time then creation, with microtasks between them', async () => {
    const js = `window.order = [];
      setTimeout(() => order.push('b 20'), 20);
      setTimeout(() => { order.push('a 10'); Promise.resolve().then(() => order.push('micro after a')); }, 10);
      setTimeout(() => order.push('c 20'), 20);
      const id = setInterval(() => order.push('tick ' + Date.now() % 1000), 15);
      setTimeout(() => clearInterval(id), 31);`;
    const r = await run(
      page('', js),
      `expect(clock.pending()).toBe(5);
       await clock.tick(25);
       expect(order).toEqual(['a 10', 'micro after a', 'tick 15', 'b 20', 'c 20']);
       expect(clock.now()).toBe(25);
       expect(performance.now()).toBe(25);
       await clock.runAll();
       expect(order[order.length - 1]).toBe('tick 30');
       expect(clock.pending()).toBe(0);`,
    );
    expect(r).toMatchObject({ ok: true });
  });

  it('stops runAll on a timer that never runs out', async () => {
    const r = await run(page('', 'setInterval(() => {}, 100);'), 'await clock.runAll();');
    expect(r.ok).toBe(false);
    expect(r.message).toMatch(/^clock\.runAll stopped after 1000 timers/);
  });

  it('leaves real timers alone with clock: real', async () => {
    const r = await run(page('', ''), `expect(clock).toBe(null); await new Promise((r) => setTimeout(r, 5));`, { clock: 'real' });
    expect(r).toMatchObject({ ok: true });
  });

  it('runs setup before the user code', async () => {
    const r = await run(page('', 'window.got = api.items.length;'), 'expect(got).toBe(2);', { setup: 'window.api = { items: [1, 2] };' });
    expect(r).toMatchObject({ ok: true });
  });
});

describe('loop guard', () => {
  it('guards while, classic for, for of and do while without adding lines', () => {
    const src = 'while (x) y();\nfor (let i = 0; i < n; i++) {}\nfor (;;) {}\nfor (const v of list) { use(v) }\ndo { k-- } while (k > 0);';
    const out = guardLoops(src);
    expect(out).toBe(
      'while (__ltlLoopGuard() && (x)) y();\nfor (let i = 0;__ltlLoopGuard() && ( i < n); i++) {}\nfor (;__ltlLoopGuard() && (true);) {}\nfor (const v of list) {__ltlLoopGuard(); use(v) }\ndo { k-- } while (__ltlLoopGuard() && (k > 0));',
    );
    expect(out.split('\n')).toHaveLength(src.split('\n').length);
  });

  it('leaves strings, comments, regexes and property names alone', () => {
    const src = `const s = "while (x)"; // for (;;)\nconst r = /for(/g; obj.while(1); /* while */ const t = \`for \${a}\`;`;
    expect(guardLoops(src)).toBe(src);
  });

  it('stops an infinite loop in the user code', async () => {
    const r = await run(page('', 'let i = 0;\nwhile (true) { i++; }'), '');
    expect(r.ok).toBe(false);
    expect(r.message).toMatch(/^Your JS threw an error on line 2: This looks like an infinite loop/);
  });

  it('stops an infinite loop inside an event handler', async () => {
    const r = await run(page('<button>Go</button>', 'document.querySelector("button").onclick = () => { for (;;) {} };'), `await click(getByRole('button'));`);
    expect(r.ok).toBe(false);
    expect(r.message).toMatch(/^Your code threw an error: This looks like an infinite loop/);
  });
});

describe('failure messages', () => {
  it('reads an assertion failure as plain words', async () => {
    expect((await run(page('', ''), 'expect(2).toBe(3);')).message).toBe('Expected 3 but got 2');
    expect((await run(page('', ''), "expect([1, 2]).toEqual([1, 3]);")).message).toBe('Expected [1, 3] but got [1, 2]');
    expect((await run(page('<p id="x"></p>', ''), "expect($('#x')).toBe(null);")).message).toBe('Expected null but got <p id="x">');
    expect((await run(page('', ''), "await expect(Promise.resolve(1)).rejects.toThrow('no');")).message).toBe(
      'Expected the promise to reject but it resolved with 1',
    );
  });

  it('supports the shared matcher list, spies included', async () => {
    const ok = await run(
      page('<button>Go</button>', ''),
      `const onClick = spy();
       getByRole('button').addEventListener('click', onClick);
       await click(getByRole('button'));
       expect(onClick).toHaveBeenCalled();
       expect(onClick).toHaveBeenCalledTimes(1);
       expect(onClick.calls[0][0].type).toBe('click');
       const f = spy();
       f(1, 'a');
       expect(f).toHaveBeenCalledWith(1, 'a');
       expect(f).not.toHaveBeenCalledWith(2);
       expect(null).toBeNull();
       expect(undefined).toBeUndefined();
       expect(0).toBeDefined();
       expect(3).toBeGreaterThan(2);
       expect(3).toBeGreaterThanOrEqual(3);
       expect(1).toBeLessThan(2);
       expect(2).toBeLessThanOrEqual(2);
       expect(Date.now()).toBeGreaterThan(1700000000000);
       expect(clock.now()).toBe(0);`,
    );
    expect(ok).toMatchObject({ ok: true });
    expect((await run(page('', ''), 'const f = spy(); f(1); expect(f).toHaveBeenCalledWith(2);')).message).toBe('Expected a call with [2] but got [1]');
    expect((await run(page('', ''), 'expect(1).toBeGreaterThan(2);')).message).toBe('Expected more than 2 but got 1');
  });

  it('fails a test that never settles after timeoutMs', async () => {
    const r = await run(page('', ''), 'await new Promise(() => {});', { timeoutMs: 100 });
    expect(r).toMatchObject({ ok: false, message: 'This test never finished: a promise never settled' });
  });

  it('reports errors in user code with the line', async () => {
    const load = await run(page('', 'const a = 1;\ndocument.querySelector("#missing").addEventListener("click", () => {});'), '');
    expect(load.message).toBe("Your JS threw an error on line 2: TypeError: Cannot read properties of null (reading 'addEventListener')");
    const handler = await run(page('<button>Go</button>', 'document.querySelector("button").onclick = () => {\n  null.x;\n};'), `await click(getByRole('button'));`);
    expect(handler.message).toBe("Your code threw an error: TypeError: Cannot read properties of null (reading 'x') (line 2)");
  });

  it('captures console output per test', async () => {
    const r = await run(page('', 'console.log("loaded", { a: 1 });'), 'console.warn("from the test");');
    expect(r.logs).toBe('loaded {a: 1}\n[warn] from the test');
  });
});
