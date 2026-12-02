// Interview drill, story workspace (SPEC 10). Fictional company and engineer; no real company named.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'why-here',
  title: 'Why this company',
  module: 'behavioural',
  topic: 'Motivation for the role',
  difficulty: 'easy',
  minutes: 15,
  lesson: 'star-stories',
  problem: {
    statement: [
      'The interviewer asks: "Why do you want to work here, and why this role?"',
      'A weak answer could apply to any company: great culture, interesting problems, room to grow. A strong answer connects something specific about this company and this role to something specific about you. Prepare a version in about a minute, for a company you would genuinely consider.',
    ],
    examples: [],
    constraints: [
      'At least two details that are only true of this company',
      'About 60 seconds spoken, roughly 150 words',
      'Honest: it should be the real reason, not the safe one',
    ],
  },
  workspace: {
    kind: 'story',
    question: 'Why do you want to work here, and why this role?',
    listensFor: [
      'Specific reasons that could not be pasted into another company\'s interview',
      'A link between the work and your own history or interests',
      'You understand what the role will actually involve day to day',
      'Genuine energy, and a reason you would stay, not just arrive',
    ],
    fields: [
      { title: 'The company', prompt: 'One or two specific things about what they build or how they work that pulled you in.' },
      { title: 'The role', prompt: 'What this job involves that you want to be doing.' },
      { title: 'My story', prompt: 'A moment or project in your past that connects to it.' },
      { title: 'What I bring', prompt: 'One thing you can contribute from the start.' },
      { title: 'What I want next', prompt: 'What you hope to learn or grow into here.' },
    ],
    rubric: [
      'At least two reasons are specific to this company and its product',
      'You describe the role accurately, not just the brand',
      'A real moment from your history explains the interest',
      'You say what you would contribute, not only what you would receive',
      'It does not lean on salary, perks or prestige as the main reason',
      'It lasts about a minute and sounds like you talking',
    ],
    example: [
      'Two things made me apply to Harbourlight. First, you build the software that coastal rescue teams use to plan a search, and you publish how the drift model works. Few teams explain a hard technical choice that openly, and it told me engineers here are trusted to be right in public.',
      'Second, this role sits between the field teams and the platform. In my last job I spent a summer with warehouse staff watching them fight our scanner app, and our next release was the best we ever shipped. I want a job where I keep going to see the users.',
      'What I can bring early is mobile reliability work. I rebuilt our offline sync so that scans were never lost on bad networks, and from your post about patchy signal at sea I think that is close to your daily reality.',
      'Longer term, I want to learn how to work with geospatial data properly, which I have only touched. Your team has people who know it deeply, and I would like to become one of them.',
    ],
    followUps: [
      'What else are you looking at, and how does this compare?',
      'What would make you leave in a year?',
      'What part of this role worries you?',
      'What do you know about our users?',
    ],
  },
};

export default drill;
