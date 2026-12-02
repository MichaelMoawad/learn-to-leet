// Interview drill, design workspace (SPEC 10). Real-time notifications.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'live-notifications',
  title: 'Real-time notifications',
  module: 'design',
  topic: 'Push, fan-out, read state',
  difficulty: 'medium',
  minutes: 40,
  lesson: 'design-round-framework',
  problem: {
    statement: [
      'Design the notification system for a team collaboration product. People get a notification when someone mentions them, replies to their comment, assigns them a task or shares a file. The bell icon shows an unread count, a panel lists recent notifications, and new ones should appear within a couple of seconds while the app is open.',
      'Walk through how events become notifications, how they reach the browser, how read and unread state is kept across a person\'s phone and laptop, and what happens when one event must notify a very large group, such as an announcement to a whole company.',
    ],
    examples: [],
    constraints: [
      '10 million users, about 2 million connected at peak',
      'A normal event notifies 1 to 20 people, an announcement up to 200,000',
      'New notifications visible in under 2 seconds when the app is open',
    ],
  },
  workspace: {
    kind: 'design',
    timeBox: 40,
    sections: [
      { title: 'Requirements and scale', prompt: 'Which notification types, which channels (in app, email, push), and the numbers you design for.' },
      { title: 'Data model and read state', prompt: 'What a notification row looks like, how unread counts and read marks work across devices.' },
      { title: 'Delivery to the browser', prompt: 'Polling, long polling, server sent events or WebSockets, and why. Reconnects and missed messages.' },
      { title: 'Fan-out and batching', prompt: 'How one event becomes many notifications, the announcement case, and grouping noisy events.' },
      { title: 'Failures and preferences', prompt: 'Duplicates, lost messages, mute settings, quiet hours, and what you would monitor.' },
    ],
    rubric: [
      {
        title: 'Scope and numbers',
        points: [
          'Asked which types and channels are in scope and how fresh "live" must be',
          'Did the arithmetic: 2 million connections is the real constraint, not the event rate',
        ],
      },
      {
        title: 'Data and read state',
        points: [
          'One row per recipient and notification, keyed by user and time, so the panel is one range read',
          'Read state stored on the server, not the device, so phone and laptop agree',
          'Unread count kept as a counter or capped query ("99+"), not counted from scratch on every page load',
          'Mark all as read done as a watermark timestamp rather than updating thousands of rows',
        ],
      },
      {
        title: 'Delivery',
        points: [
          'Compared polling, server sent events and WebSockets, and picked one with a reason (one way push is enough, so SSE or a WebSocket)',
          'Client reconnects with the last seen id and the server replays what was missed',
          'Pub/sub layer routes a notification to whichever gateway holds that user\'s connection',
          'Falls back to polling or a refetch on focus when the connection is unavailable',
        ],
      },
      {
        title: 'Fan-out and failures',
        points: [
          'Separates the event from the per-user notification, produced by a queue worker, not the request path',
          'Announcement case: fan-out in chunks, or write on read for huge audiences, with a stated trade-off',
          'Dedupes by event id and recipient so retries never double notify',
          'Groups noisy events ("5 people replied") and respects mute and quiet hours',
        ],
      },
    ],
    modelAnswer: [
      '**Requirements.** Four types (mention, reply, assignment, share), delivered in app, with email as a fallback for people who are offline. Fresh means under 2 seconds. The number that shapes the design is 2 million concurrent connections; the event rate is modest by comparison.',
      '**Data model.** An event happens once, then a worker writes one `notifications` row per recipient with `userId`, `id`, `type`, `actorId`, `objectId` and `createdAt`, keyed by user then time so the panel is a single range read of the latest 50. Read state lives on the server as a per-user `readUpTo` watermark plus a small set of individually read ids. "Mark all as read" moves the watermark instead of touching rows. The unread count is a counter per user, capped for display at 99+, and corrected by a periodic recount.',
      '**Delivery.** Polling every few seconds across 2 million clients is about a million requests per second of mostly empty answers, so I would push. Only the server talks, so server sent events would do, but a WebSocket is fine if the product already has one. Gateways hold the connections and subscribe to a pub/sub channel per connected user. A notification worker publishes to that channel, and whichever gateway holds the connection forwards it. Each message carries an increasing id; on reconnect the client sends the last id it saw and the server replays the gap from the table. If the socket cannot connect, the client falls back to polling every 30 seconds and refetches on tab focus.',
      '**Fan-out.** Request handlers only append the event to a queue. Workers expand the audience and write rows in batches. For a 200,000 person announcement I would not write 200,000 rows at once: chunk the work so it finishes in seconds and does not starve normal traffic, or for company wide posts store one shared row and merge it at read time. The trade-off is simpler writes against a slightly more complex read.',
      '**Failures and preferences.** Queues are at least once, so the worker dedupes on event id plus recipient. Noisy events are grouped by object ("5 replies on your comment") within a short window. Mute settings and quiet hours are checked in the worker, so muted notifications are never stored or pushed. I would monitor delivery latency at the 99th percentile, queue depth and connection count per gateway.',
    ],
    followUps: [
      'A gateway crashes with 100,000 connections on it. What happens to those users?',
      'How do you keep the unread badge correct when the same notification is read on two devices?',
      'How would you add mobile push without notifying someone twice when they are active on the web?',
      'How would you delete a notification when the comment it points to is deleted?',
      'The announcement case now covers 5 million users. What changes?',
    ],
  },
};

export default drill;
