// Drill with a CODE workspace: class design with follow-up requirements (SPEC 10.3).
// Parts 1 and 2 use TokenBucket only; part 3 adds RateLimiter. No em or en dashes anywhere.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'token-bucket',
  title: 'Token bucket limiter',
  module: 'practical-coding',
  topic: 'Rate limiting',
  difficulty: 'medium',
  minutes: 25,
  problem: {
    statement: [
      'Build a `TokenBucket` class to rate limit an API. `new TokenBucket(capacity, refillPerSecond)` creates a bucket that starts full with `capacity` tokens.',
      '`take(n = 1)` asks for n tokens. If the bucket holds at least n, remove them and return `true`. Otherwise return `false` and remove nothing.',
      'Tokens drip back in over time at `refillPerSecond`, up to `capacity` and never beyond. Do not run a timer: work out the refill from the clock (`Date.now()`) each time someone calls `take`. Tokens can be fractional, so half a second at 1 per second gives half a token.',
    ],
    examples: [
      {
        input: 'bucket = new TokenBucket(2, 1); take(), take(), take()',
        output: 'true, true, false',
        note: 'The third call arrives before any token has dripped back.',
      },
      {
        input: 'one second later: take()',
        output: 'true',
      },
    ],
    constraints: ['capacity and refillPerSecond are positive numbers.', 'Use Date.now() for time, no timers.'],
  },
  workspace: {
    kind: 'code',
    exports: ['TokenBucket', 'RateLimiter'],
    starter: `class TokenBucket {
  constructor(capacity: number, refillPerSecond: number) {
    // Store the settings. Start with a full bucket and remember what time it is.
  }

  // Top up from the time passed, then remove n tokens if there are enough. Return whether it worked.
  take(n: number = 1): boolean {
    // Replace this line with your version.
    return false;
  }
}

class RateLimiter {
  constructor(capacity: number, refillPerSecond: number) {
    // Part 3: keep one bucket per key.
  }

  // Part 3: take n tokens from the bucket that belongs to this key.
  allow(key: string, n: number = 1): boolean {
    return false;
  }
}
`,
    solution: `class TokenBucket {
  private tokens: number;
  private last: number;

  constructor(private capacity: number, private refillPerSecond: number) {
    this.tokens = capacity;
    this.last = Date.now();
  }

  // Lazy refill: no timer, just add what the elapsed time is worth.
  private refill(): void {
    const now = Date.now();
    const seconds = (now - this.last) / 1000;
    this.tokens = Math.min(this.capacity, this.tokens + seconds * this.refillPerSecond);
    this.last = now;
  }

  take(n: number = 1): boolean {
    this.refill();
    if (this.tokens < n) return false;
    this.tokens -= n;
    return true;
  }

  // Milliseconds until take(n) would succeed. Does not consume anything.
  waitTime(n: number = 1): number {
    if (n > this.capacity) return Infinity;
    this.refill();
    if (this.tokens >= n) return 0;
    const missing = n - this.tokens;
    // Round up so that waiting this long really is enough. The small epsilon absorbs float noise.
    return Math.ceil((missing / this.refillPerSecond) * 1000 - 1e-9);
  }
}

class RateLimiter {
  private buckets = new Map<string, TokenBucket>();

  constructor(private capacity: number, private refillPerSecond: number) {}

  private bucketFor(key: string): TokenBucket {
    let bucket = this.buckets.get(key);
    if (!bucket) {
      bucket = new TokenBucket(this.capacity, this.refillPerSecond);
      this.buckets.set(key, bucket);
    }
    return bucket;
  }

  allow(key: string, n: number = 1): boolean {
    return this.bucketFor(key).take(n);
  }

  waitTime(key: string, n: number = 1): number {
    return this.bucketFor(key).waitTime(n);
  }
}
`,
    parts: [
      {
        title: 'Take tokens and refill',
        brief: [
          'Build `TokenBucket` with `take(n = 1)`. It starts full, a refused take removes nothing, and tokens come back at `refillPerSecond` measured from `Date.now()`, never past `capacity`. Fractions of a token count.',
        ],
        tests: [
          {
            name: 'starts full',
            code: `const bucket = new TokenBucket(3, 1);
expect(bucket.take()).toBe(true);
expect(bucket.take()).toBe(true);
expect(bucket.take()).toBe(true);
expect(bucket.take()).toBe(false);`,
          },
          {
            name: 'take with a count uses that many tokens',
            code: `const bucket = new TokenBucket(5, 1);
expect(bucket.take(3)).toBe(true);
expect(bucket.take(3)).toBe(false);
expect(bucket.take(2)).toBe(true);`,
          },
          {
            name: 'a refused take keeps the tokens',
            code: `const bucket = new TokenBucket(3, 1);
expect(bucket.take(4)).toBe(false);
// Nothing was removed by the failed call, so all three are still there.
expect(bucket.take(3)).toBe(true);`,
          },
          {
            name: 'one token comes back per interval',
            code: `const bucket = new TokenBucket(2, 1);
bucket.take();
bucket.take();
expect(bucket.take()).toBe(false);
await clock.tick(1000);
expect(bucket.take()).toBe(true);
expect(bucket.take()).toBe(false);`,
          },
          {
            name: 'refill stops at capacity',
            code: `const bucket = new TokenBucket(2, 1);
bucket.take(2);
await clock.tick(60000);
expect(bucket.take(2)).toBe(true);
// A minute of waiting must not bank 60 tokens.
expect(bucket.take()).toBe(false);`,
          },
          {
            name: 'fractions of a token add up across calls',
            code: `const bucket = new TokenBucket(1, 1);
bucket.take();
await clock.tick(600);
expect(bucket.take()).toBe(false);
// The failed call must not throw away the 0.6 already earned.
await clock.tick(400);
expect(bucket.take()).toBe(true);`,
          },
          {
            name: 'a higher rate refills faster',
            code: `const bucket = new TokenBucket(10, 5);
bucket.take(10);
await clock.tick(1000);
expect(bucket.take(5)).toBe(true);
expect(bucket.take()).toBe(false);`,
          },
        ],
      },
      {
        title: 'How long until I can retry',
        brief: [
          'The API wants to send a `Retry-After` header. Add `waitTime(n = 1)`: the milliseconds until `take(n)` would succeed, as a whole number rounded up. Return 0 when the tokens are there now and `Infinity` when n is more than the capacity. It must not consume anything.',
        ],
        tests: [
          {
            name: 'waitTime is 0 when tokens are available',
            code: `const bucket = new TokenBucket(3, 1);
expect(bucket.waitTime()).toBe(0);
expect(bucket.waitTime(3)).toBe(0);`,
          },
          {
            name: 'waitTime counts the missing tokens',
            code: `const bucket = new TokenBucket(2, 1);
bucket.take(2);
expect(bucket.waitTime(1)).toBe(1000);
expect(bucket.waitTime(2)).toBe(2000);`,
          },
          {
            name: 'waitTime shrinks as time passes',
            code: `const bucket = new TokenBucket(2, 1);
bucket.take(2);
await clock.tick(400);
expect(bucket.waitTime(1)).toBe(600);`,
          },
          {
            name: 'waitTime rounds up to a whole millisecond',
            code: `const bucket = new TokenBucket(1, 3);
bucket.take();
// One token at 3 per second takes 333.33 ms.
expect(bucket.waitTime()).toBe(334);`,
          },
          {
            name: 'waiting that long makes take succeed',
            code: `const bucket = new TokenBucket(5, 2);
bucket.take(5);
const wait = bucket.waitTime(3);
await clock.tick(wait - 1);
expect(bucket.take(3)).toBe(false);
await clock.tick(1);
expect(bucket.take(3)).toBe(true);`,
          },
          {
            name: 'waitTime does not consume tokens',
            code: `const bucket = new TokenBucket(2, 1);
bucket.waitTime(2);
bucket.waitTime(2);
expect(bucket.take(2)).toBe(true);`,
          },
          {
            name: 'a request bigger than the bucket never succeeds',
            code: `const bucket = new TokenBucket(3, 1);
expect(bucket.waitTime(4)).toBe(Infinity);
expect(bucket.take(4)).toBe(false);`,
          },
        ],
      },
      {
        title: 'One bucket per user',
        brief: [
          'One shared bucket punishes everyone for one noisy client. Add a `RateLimiter(capacity, refillPerSecond)` class with `allow(key, n = 1)` and `waitTime(key, n = 1)`. Every key gets its own bucket, created full the first time the key is seen, all using the same settings.',
        ],
        tests: [
          {
            name: 'keys have separate buckets',
            code: `const limiter = new RateLimiter(2, 1);
expect(limiter.allow('ada')).toBe(true);
expect(limiter.allow('ada')).toBe(true);
expect(limiter.allow('ada')).toBe(false);
// Ada being out of tokens says nothing about Grace.
expect(limiter.allow('grace')).toBe(true);`,
          },
          {
            name: 'a new key starts full',
            code: `const limiter = new RateLimiter(3, 1);
expect(limiter.allow('ada', 3)).toBe(true);
expect(limiter.allow('ada')).toBe(false);`,
          },
          {
            name: 'each key refills on its own schedule',
            code: `const limiter = new RateLimiter(1, 1);
limiter.allow('ada');
await clock.tick(500);
limiter.allow('grace');
await clock.tick(500);
// Ada has waited 1000 ms and Grace only 500.
expect(limiter.allow('ada')).toBe(true);
expect(limiter.allow('grace')).toBe(false);`,
          },
          {
            name: 'the same key shares one bucket',
            code: `const limiter = new RateLimiter(5, 1);
expect(limiter.allow('ada', 3)).toBe(true);
expect(limiter.allow('ada', 3)).toBe(false);
expect(limiter.allow('ada', 2)).toBe(true);`,
          },
          {
            name: 'waitTime is per key',
            code: `const limiter = new RateLimiter(1, 1);
limiter.allow('ada');
expect(limiter.waitTime('ada')).toBe(1000);
expect(limiter.waitTime('grace')).toBe(0);`,
          },
        ],
      },
    ],
    hints: [
      'Store the token count and the time of the last refill. At the start of every call, add (now - last) / 1000 * refillPerSecond, cap at capacity, and set last to now.',
      'Always update the clock timestamp when you refill, even if the take then fails, and keep tokens as a plain number so fractions survive. For waitTime, the missing tokens divided by the rate gives seconds, so multiply by 1000 and round up.',
      'For part 3, keep a Map from key to TokenBucket and create the bucket the first time you see a key. The limiter can simply delegate to the bucket.',
    ],
  },
};

export default drill;
