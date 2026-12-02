import { describe, expect, it } from 'vitest';
import drill from '../../src/content/interview/drills/star-rating';
import { checkUiWorkspace, runUiWorkspaceNode } from '../../src/interview/ui/check';
import type { UiWorkspace } from '../../src/content/interview-schema';
import { interviewModules } from '../../src/content/interview/modules';

const ws = drill.workspace as UiWorkspace;

describe('checkUiWorkspace', () => {
  it('passes the star rating sample', async () => {
    expect(await checkUiWorkspace(ws)).toEqual([]);
  });

  it('the starter fails part 1 and the solution passes everything', async () => {
    const starter = await runUiWorkspaceNode(ws.starter, ws, 0);
    expect(starter.some((r) => !r.ok)).toBe(true);
    const solution = await runUiWorkspaceNode(ws.solution, ws);
    expect(solution.every((r) => r.ok)).toBe(true);
  });

  it('flags a starter that already passes, duplicate names and shape limits', async () => {
    const bad: UiWorkspace = {
      ...ws,
      starter: ws.solution,
      hints: ['only one'],
      parts: [{ ...ws.parts[0], tests: [ws.parts[0].tests[0], { ...ws.parts[0].tests[1], name: ws.parts[0].tests[0].name }] }],
    };
    const problems = await checkUiWorkspace(bad);
    expect(problems).toContain('has 1 hints; 2 or 3 allowed');
    expect(problems).toContain(`test name "${ws.parts[0].tests[0].name}" is used twice`);
    const fixed = await checkUiWorkspace({ ...bad, hints: ws.hints, parts: [ws.parts[0]] });
    expect(fixed).toEqual(['starter passes every test in part 1; it should fail at least one']);
  });

  it('reports which solution test fails and why', async () => {
    const broken = { ...ws, solution: { ...ws.solution, js: ws.solution.js.replace("' of ' + MAX", "' out of ' + MAX") } };
    const problems = await checkUiWorkspace(broken);
    expect(problems[0]).toBe('solution fails "live text shows the rating" (part 1): Expected "4 of 5" but got "4 out of 5"');
  });
});

describe('star rating sample', () => {
  it('matches its manifest entry', () => {
    const item = interviewModules.flatMap((m) => m.items.map((i) => ({ ...i, module: m.slug }))).find((i) => i.slug === drill.slug);
    expect(item).toMatchObject({ title: drill.title, kind: 'drill', workspace: 'ui', module: drill.module });
  });

  it('keeps to the copy rules', () => {
    const text = JSON.stringify(drill);
    expect(text).not.toMatch(/[\u2013\u2014]/);
    expect(text).not.toMatch(/leetify/i);
    const words = drill.problem.statement.join(' ').split(/\s+/).length;
    expect(words).toBeGreaterThanOrEqual(30);
    expect(words).toBeLessThanOrEqual(200);
  });
});
