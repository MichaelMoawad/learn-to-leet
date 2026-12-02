// Interview drill, design workspace (SPEC 10). API for model sampling, vendor neutral.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'sampling-api',
  title: 'An API for model sampling',
  module: 'ai-engineering',
  topic: 'LLM API design',
  difficulty: 'hard',
  minutes: 40,
  lesson: 'long-running-llm-jobs',
  problem: {
    statement: [
      'You work for a model provider and are designing the public HTTP API that lets customers send a conversation to a large language model and get a reply back. Replies can take from half a second to a minute and are produced token by token. Customers range from hobbyists to companies sending millions of requests a day.',
      'Design the API. Cover the request and response shape, how streaming works, how a client can retry safely, rate limits and quotas, error handling, how you would cancel a request, and how you would change the API over time without breaking anyone.',
    ],
    examples: [],
    constraints: [
      'Replies take 0.5 to 60 seconds and cost real money per token',
      'Clients on flaky networks will retry and disconnect mid reply',
      'Existing integrations must keep working for years',
    ],
  },
  workspace: {
    kind: 'design',
    timeBox: 40,
    sections: [
      { title: 'Requirements and request shape', prompt: 'Who calls this and why. The request fields, the response fields, and what is in usage reporting.' },
      { title: 'Streaming', prompt: 'How tokens reach the client as they are produced, the wire format, and what happens on disconnect.' },
      { title: 'Idempotency and cancellation', prompt: 'Safe retries when the client does not know if the first request worked. Stopping work that is no longer wanted.' },
      { title: 'Rate limits and quotas', prompt: 'What you limit (requests, tokens, concurrency), how clients learn their limits, fairness between customers.' },
      { title: 'Errors and versioning', prompt: 'Error shape, which errors are retryable, and how the API evolves without breaking callers.' },
    ],
    rubric: [
      {
        title: 'Request and response',
        points: [
          'Request carries messages with roles, a model name, a maximum output length and sampling settings, with sensible defaults',
          'Response reports why it stopped (finished, hit the length limit, filtered) and token usage for input and output',
        ],
      },
      {
        title: 'Streaming',
        points: [
          'Streams with server sent events or chunked responses, each event a small delta, with a clear final event',
          'Errors that happen mid stream arrive as an event, because the HTTP status was already sent',
          'Says what the client keeps if the connection drops: partial text is usable, and the request is not resumable unless designed so',
        ],
      },
      {
        title: 'Retries and cancellation',
        points: [
          'Idempotency key header, with the server storing the result for a window (for example 24 hours) and returning it on a repeat',
          'Closing the connection cancels generation so the customer stops paying for tokens nobody reads',
          'Distinguishes retryable errors (429, 503, timeouts) from permanent ones (400, 401)',
        ],
      },
      {
        title: 'Limits and evolution',
        points: [
          'Limits on tokens per minute as well as requests per minute, because cost scales with tokens',
          'Rate limit headers and a retry-after on 429 so clients can back off properly',
          'Concurrency caps and per customer fairness so one heavy customer cannot starve others',
          'Versioning through a dated version header or path, additive changes only inside a version, clients ignore unknown fields',
        ],
      },
    ],
    modelAnswer: [
      '**Requirements and shape.** One main endpoint, `POST /v1/messages`. The body has `model`, `messages` (each with a `role` and `content`), `max_output_tokens`, `temperature` and a `stream` flag. The response has the generated content, a `stop_reason` (finished, length, filtered) and `usage` with input and output token counts, because that is what customers are billed on and what they use to tune cost.',
      '**Streaming.** With `stream: true` the server replies with server sent events: a start event, many small delta events with the new text, then a final event with the stop reason and usage. Once headers are sent the status is already 200, so a failure halfway through must arrive as an error event. If the connection drops, the client keeps the text it received. I would not promise resumption in the first version; resuming means storing partial output per request and is a feature to add when customers ask.',
      '**Idempotency and cancellation.** Callers send an `Idempotency-Key` header. The server stores the outcome for 24 hours; a repeat with the same key and body returns the stored result or attaches to the request still running, and the same key with a different body is a 422. When the client closes the connection, the server cancels generation, so nobody pays for output that is never read. Billing counts the tokens actually produced.',
      '**Rate limits and quotas.** Requests per minute alone is the wrong unit, since one request can cost a hundred times another. I would limit input plus output tokens per minute, requests per minute and concurrent streams, each per customer and tier. Every response carries headers showing the limit, what remains and when it resets, and a 429 includes `retry-after`. Reserve estimated output tokens at admission and refund the difference when the reply ends. A separate monthly spend quota protects the customer from a runaway loop.',
      '**Errors and versioning.** Errors share one shape: `{ type, message, request_id }`. 400 and 401 are permanent, while 429, 503 and timeouts are retryable with exponential backoff and jitter. Versions are pinned by a dated header. Inside a version I only add optional fields and new enum values, and the docs tell clients to ignore what they do not recognise. Breaking changes ship as a new version with a long deprecation window and warning headers.',
    ],
    followUps: [
      'A customer retries a timed out request without an idempotency key and gets billed twice. How do you prevent or fix that?',
      'How would you support a batch endpoint for non urgent work at a lower price?',
      'How do you stop a customer from asking for a 500,000 token reply and holding capacity for minutes?',
      'How would you let a client resume a stream after a dropped connection?',
      'How would you add tool calling to this API without breaking old clients?',
    ],
  },
};

export default drill;
