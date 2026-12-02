// Interview drill, story workspace (SPEC 10). Fictional company and engineer; no real company named.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'critique-the-company',
  title: 'Critique our direction',
  module: 'behavioural',
  topic: 'Informed product critique',
  difficulty: 'hard',
  minutes: 20,
  lesson: 'star-stories',
  problem: {
    statement: [
      'The interviewer says: "You have seen our product. What would you change, or what worries you about our direction?"',
      'This is not a trap to make you criticise, and it is not a chance to flatter. They want to see that you did your homework, that you can name a real trade-off without being rude, and that you come with an idea. Prepare a critique of a company you might interview with, in about ninety seconds spoken.',
    ],
    examples: [],
    constraints: [
      'Based on things you actually used or read, not guesses',
      'About 90 seconds spoken, roughly 200 words',
      'Respectful: the team made these choices for reasons',
    ],
  },
  workspace: {
    kind: 'story',
    question: 'You have seen our product. What would you change, or what worries you about our direction?',
    listensFor: [
      'You used the product or read their material, and you cite specifics',
      'You name a trade-off, not just a flaw',
      'You show you understand why they chose as they did',
      'You come with a suggestion, and say how you would test it',
    ],
    fields: [
      { title: 'What I observed', prompt: 'One or two concrete things you used or read, stated as facts.' },
      { title: 'The trade-off', prompt: 'What the team gained by choosing this, and what it costs.' },
      { title: 'My concern', prompt: 'Why the cost may grow as the company grows. Stay specific and measured.' },
      { title: 'A suggestion', prompt: 'One small idea, and how you would find out whether it works.' },
      { title: 'Where I could help', prompt: 'How your own experience connects to the problem.' },
    ],
    rubric: [
      'It opens with something you actually did or read, not a general opinion',
      'The observation is a fact, and the opinion is clearly marked as yours',
      'You acknowledge a reason the team chose this, so it is not a dismissal',
      'You name what the choice costs and who feels that cost',
      'The suggestion is small and testable, not a rewrite of the product',
      'You admit what you cannot see from outside',
      'The tone is curious and collegial, never superior',
    ],
    example: [
      'I spent a week using Tidewell, your scheduling tool for clinics, and read the engineering post about your move to a single shared calendar model. Two things stood out. Booking a patient takes three taps, which is great. But when I tried recurring appointments for a fake clinic with two rooms, the conflict warnings only appeared after saving.',
      'I can see why. Checking conflicts as you type would mean a slower, more complex booking form, and your post says fast booking is the whole pitch. So you chose speed and cleaned up conflicts afterwards. My worry is that this cost is small for a three person clinic and grows quickly with a ten room practice, where one double booking costs a real patient visit.',
      'One idea I would try is a soft check: keep the three tap flow, but run the conflict query in the background while the confirmation screen shows, and flag it before the patient is told. I would test it on a slice of larger clinics and watch how many double bookings get caught against how many bookings slow down.',
      'I cannot see your data, so I may be wrong about how often this happens. I spent two years on a booking system with a similar tension, so this is a problem I would enjoy working on.',
    ],
    followUps: [
      'What would you need to see to change your mind?',
      'If we only had one engineer for this, would you still do it first?',
      'What do you think we do best that we should protect?',
      'How would you raise a concern like this inside the team, not in an interview?',
    ],
  },
};

export default drill;
