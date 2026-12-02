// Interview drill, design workspace (SPEC 10). Crawler that collects images.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'image-scraper',
  title: 'Design an image scraper',
  module: 'design',
  topic: 'Web crawler for images',
  difficulty: 'medium',
  minutes: 40,
  lesson: 'design-round-framework',
  problem: {
    statement: [
      'Design a service that is given a list of starting web pages and collects the images found on them and on the pages they link to, up to a set depth. For each image it stores the file and some details such as size, type and the page it came from, so a team can later search and review them.',
      'Walk through how the crawl is organised, how work is queued and spread over many machines, how you stay polite to the sites you visit, how you avoid fetching and storing the same image twice, and how you cope with failures.',
    ],
    examples: [],
    constraints: [
      'About 10 million pages per day across many different sites',
      'Must respect each site\'s crawl rules and not overload it',
      'Pages are slow, broken or hostile more often than you would expect',
    ],
  },
  workspace: {
    kind: 'design',
    timeBox: 40,
    sections: [
      { title: 'Requirements and scope', prompt: 'What is crawled, how deep, how fresh, and the volumes you design for.' },
      { title: 'Crawl pipeline', prompt: 'The stages from a URL to a stored image, and the queues between them.' },
      { title: 'Politeness and rules', prompt: 'Per-site limits, robots rules, identification, and back-off.' },
      { title: 'Dedupe and storage', prompt: 'URL dedupe, image dedupe, where files and details live.' },
      { title: 'Failures and safety', prompt: 'Retries, timeouts, traps, bad files and abuse.' },
      { title: 'Scale and trade-offs', prompt: 'Bottlenecks, cost, monitoring and what you would cut.' },
    ],
    rubric: [
      {
        title: 'Scope',
        points: [
          'Gave numbers: 10 million pages a day is about 115 pages per second, and an image fetch multiplies that several times',
          'Asked about depth, freshness and whether JavaScript-rendered pages matter',
        ],
      },
      {
        title: 'Pipeline',
        points: [
          'Separate stages (fetch page, parse links and image URLs, fetch image, process and store) joined by queues so each scales on its own',
          'A URL frontier with a depth counter, so the crawl stops at the limit',
          'Workers are stateless and idempotent, so a message can be redelivered safely',
        ],
      },
      {
        title: 'Politeness',
        points: [
          'Queue or partition by domain so one site gets one fetcher at a time with a delay',
          'Reads and caches robots.txt, honours crawl delay, and sends an identifying user agent',
          'Backs off on 429 and 5xx responses per domain',
        ],
      },
      {
        title: 'Dedupe and storage',
        points: [
          'URL dedupe with a normalised URL and a fast seen-set such as a Bloom filter backed by a database',
          'Content dedupe by hash of the bytes, storing the file once and many source references to it',
          'Files in object storage, details in a database, thumbnails and perceptual hash for near duplicates as an optional step',
        ],
      },
      {
        title: 'Failures and judgement',
        points: [
          'Timeouts, a size cap and content-type checking before saving; decompression bomb and huge image protection',
          'Retries with limits, then a dead-letter queue for review',
          'Crawler traps handled by depth limit, per-domain page cap and URL pattern checks',
        ],
      },
    ],
    modelAnswer: [
      '**Scope.** Ten million pages a day is roughly 115 pages a second on average, and with perhaps ten images a page the image fetches are about 1,000 a second at peak. I would ask about depth (assume three), freshness (a page is revisited at most weekly) and whether pages need JavaScript to render. I would start with plain HTML only, since a headless browser costs about ten times more per page.',
      '**Pipeline.** Four stages joined by queues. The frontier holds URLs to visit with a depth counter. Page fetchers download HTML. A parser extracts links (back to the frontier if depth allows) and image URLs (to an image queue). Image workers download, validate, hash and store. Every worker is stateless and idempotent, so a redelivered message is safe, and each stage scales independently.',
      '**Politeness.** The frontier is partitioned by domain. One partition is owned by one fetcher at a time, which enforces a delay between requests to the same site, for example one per second by default or the site\'s own crawl delay. I fetch and cache robots.txt per domain and skip disallowed paths. The user agent says who we are and how to reach us. On 429 or 5xx I back off that domain exponentially.',
      '**Dedupe and storage.** I normalise URLs (lowercase host, strip fragments and tracking parameters, sort query parameters) and check a seen-set. A Bloom filter in memory answers "definitely not seen" cheaply, and the database confirms the rest. For images I hash the bytes and store the file once in object storage under its hash; a database table records each (page, image URL, hash) sighting. A perceptual hash can be added later to catch resized copies.',
      '**Failures and safety.** Every fetch has a connect and total timeout and a size cap, for example 20 MB, checked from the content length and while streaming. I check the real content type, not just the extension, and decode images in a sandboxed worker with a pixel limit to avoid decompression bombs. Failed jobs retry three times with backoff, then go to a dead-letter queue. Depth limits and a per-domain page budget stop crawler traps like endless calendar links.',
      '**Trade-offs.** I chose eventual freshness and plain HTML over headless rendering to hold cost down. I would monitor queue depth per stage, fetch success rate per domain, and storage growth, and cut perceptual dedupe first if costs rose.',
    ],
    followUps: [
      'One site returns 429 for everything after ten requests. What does your system do?',
      'How would you revisit pages efficiently when they change at different rates?',
      'Pages need JavaScript to show their images. What changes?',
      'How do you stop the crawler being used to attack a site, or to reach internal addresses?',
      'How would you let a user say "remove all images from this domain"?',
    ],
  },
};

export default drill;
