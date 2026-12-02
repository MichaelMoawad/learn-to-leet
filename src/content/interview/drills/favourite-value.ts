// Interview drill, story workspace (SPEC 10). Behavioural: pick a value and back it with a story.
// The value below is invented for practice. It does not belong to any real company.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'favourite-value',
  title: 'Your favourite company value',
  module: 'behavioural',
  topic: 'Values with evidence',
  difficulty: 'medium',
  minutes: 15,
  lesson: 'values-round',
  problem: {
    statement: [
      'The interviewer asks: "Which of our values resonates most with you, and why?"',
      'Many people answer with a definition, which proves nothing. For practice, imagine the company lists a value called "Make it easy to trust": be open about what is working and what is not, so people can rely on you. Say why it matters to you, then show it with one short story from your own work.',
    ],
    examples: [],
    constraints: [
      'Name the value in your own words, in one sentence, with no definitions',
      'About 2 minutes spoken, roughly 300 words',
      'The story must be yours and show the value in action, not just agree with it',
    ],
  },
  workspace: {
    kind: 'story',
    question: 'Which of our values resonates most with you, and why? (Practice value: "Make it easy to trust": be open about what is working and what is not.)',
    listensFor: [
      'You pick one value and say why it is yours, not a list of several',
      'A story carries the answer, and the story really shows that value',
      'There is a moment of cost or tension, where living the value was harder than ignoring it',
      'You connect it to the way you would work in this role, without flattery',
    ],
    fields: [
      { title: 'The value, plainly', prompt: 'Say what it means to you in one sentence, as you would explain it to a friend.' },
      { title: 'Situation', prompt: 'A moment in your work where it was tested. What was happening and what was easier to do instead.' },
      { title: 'Action', prompt: 'What you did that lived the value. Be specific about the words or steps.' },
      { title: 'Result', prompt: 'What changed because of it, including a number or a reaction from someone.' },
      { title: 'Why it matters here', prompt: 'How this shows up in the way you would work on this team.' },
    ],
    rubric: [
      'You choose one value and your reason is personal, not generic',
      'The value is restated in your own words, not read back from the website',
      'The story is a real example from your work, with a specific moment',
      'The story shows a hard choice, where the value cost you something',
      'The result is concrete, with a number or a person\'s reaction',
      'You end by linking it to this role in one or two sentences',
      'The answer does not flatter the company or claim you have always lived the value',
    ],
    example: [
      'The one that sticks with me is "Make it easy to trust". To me it means telling people the awkward truth early, so they never have to guess whether you are in trouble.',
      'I was a senior data engineer at Pinewell, a small energy analytics firm. I owned a nightly pipeline that produced the figures our customers used for their monthly reports. In March, I found a bug in a unit conversion that had been inflating one meter type by about four percent for six weeks.',
      'The easy move was to fix it quietly and let the next report carry the corrected numbers. Nobody had noticed. But a few customers had already acted on those figures, and I could not be sure which.',
      'So I wrote to my manager within the hour, and then to the account team with a plain note: what was wrong, which customers and months were affected, the corrected figures, and the date the fix would land. I offered to join any calls. Three customers did ask for one.',
      'It was uncomfortable, and one customer was clearly unhappy. But all three renewed that quarter, and one told our account manager that the note was the reason they stayed. The account team also asked me to send a note like it for every data fix after that, so we made it a template.',
      'I would bring that to this team. I would rather you hear about a problem from me on day one than find it on day forty.',
    ],
    followUps: [
      'Tell me about a time you did not live up to that value.',
      'What would you do if telling the truth early made your team look bad?',
      'Which other value on the list is hardest for you?',
      'How would you tell whether a team really lives this value?',
    ],
  },
};

export default drill;
