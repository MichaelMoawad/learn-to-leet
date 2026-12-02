// Interview drill, story workspace (SPEC 10). Behavioural: ownership beyond your remit.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'ownership',
  title: 'Owning what nobody asked you to',
  module: 'behavioural',
  topic: 'Ownership and initiative',
  difficulty: 'medium',
  minutes: 15,
  lesson: 'star-stories',
  problem: {
    statement: [
      'The interviewer asks: "Tell me about a time you took ownership of something that was not your job. What made you step in, and what happened?"',
      'This question checks whether you notice problems that fall between teams and do something about them. Pick a case where nobody assigned it to you, there was a real cost to leaving it, and you followed it through to the end rather than just raising it.',
    ],
    examples: [],
    constraints: [
      'Nobody asked you to do it and it was not in your role',
      'About 2 minutes spoken, roughly 300 words',
      'You finished it or handed it over properly, not just flagged it',
    ],
  },
  workspace: {
    kind: 'story',
    question: 'Tell me about a time you took ownership of something that was not your job. What made you step in, and what happened?',
    listensFor: [
      'You noticed a gap that others had walked past, and you say why it mattered',
      'You checked with the right people before acting, so you did not trample on anyone',
      'You kept your own work on track while doing it',
      'You saw it through, including the dull parts, or handed it over cleanly',
    ],
    fields: [
      { title: 'Situation', prompt: 'What was broken or missing, and why nobody owned it.' },
      { title: 'Task', prompt: 'Why you decided to act, and the cost of leaving it alone.' },
      { title: 'Action', prompt: 'Who you talked to first, what you did yourself, and how you kept your main work moving.' },
      { title: 'Result', prompt: 'What changed, with a number if you can, and what happened to the thing afterwards.' },
      { title: 'Reflection', prompt: 'What it taught you about when to step in and when to hand something on.' },
    ],
    rubric: [
      'The gap is clear: you say why nobody owned it',
      'You explain the cost of doing nothing, in time, money or risk',
      'You asked or told the people who might care before you started',
      'You did the work yourself, not only raised a ticket',
      'The result is measured: hours saved, failures removed, people helped',
      'You say what happened to it later, who owns it now',
      'It does not sound like you were fixing other people\'s failures or seeking credit',
    ],
    example: [
      'I was a backend engineer at Tallow, a logistics start-up. Every Monday, the operations team spent about three hours reconciling a driver payments spreadsheet by hand, because an export from our system never matched the payroll tool. It sat between engineering, operations and finance, and each assumed another team would fix it.',
      'I heard about it only because I sat next to an operations analyst called Priya at lunch. It was costing roughly twelve hours of paid work a month and had twice produced a wrong payment to a driver.',
      'I told my manager I wanted to spend two afternoons on it, and she agreed as long as my sprint work stayed on track. I asked Priya to walk me through a Monday, and I asked finance which fields payroll actually needed. Then I wrote a small script that produced the export in the payroll format, with a check that flagged mismatches before anything was sent.',
      'I also did the unglamorous part. I wrote a one page guide, ran the script alongside the manual process for three weeks, and fixed two edge cases with part-time drivers.',
      'The Monday task dropped from three hours to about fifteen minutes, and we have had no wrong payments since. I handed the script to the platform team, who now own it, with a short note and a test suite.',
      'What I learned is to agree the handover at the start. I would now ask who will own it before I write the first line.',
    ],
    followUps: [
      'How did you decide it was worth your time over your own sprint work?',
      'What would you have done if your manager had said no?',
      'Did anyone object to you stepping into their area?',
      'How do you decide when to fix something yourself and when to just raise it?',
    ],
  },
};

export default drill;
