// Interview drill, design workspace (SPEC 10). Tags shared across many products.
import type { InterviewDrill } from '../../interview-schema';

const drill: InterviewDrill = {
  kind: 'drill',
  slug: 'tagging-service',
  title: 'Tags across many products',
  module: 'design',
  topic: 'Shared tagging service',
  difficulty: 'medium',
  minutes: 40,
  lesson: 'design-round-framework',
  problem: {
    statement: [
      'A company has a dozen products: a notes app, a task tracker, a file store, a calendar and more. Each wants users to put tags on its items, and today each product has its own half-built version. Design one shared tagging service they can all use.',
      'Users should be able to tag an item, remove a tag, rename a tag, see all items with a tag, and search by tag, including across products. Walk through the data model, the API, how search works, who is allowed to see which tags, and how you keep tag counts and search results consistent.',
    ],
    examples: [],
    constraints: [
      'About 50 million items and 200 million item-to-tag links',
      'Tagging an item should feel instant, search under 300 ms',
      'Tags belong to a team, and a user must never see another team\'s tags',
    ],
  },
  workspace: {
    kind: 'design',
    timeBox: 40,
    sections: [
      { title: 'Requirements and scope', prompt: 'Which operations are in, what a tag is (free text or managed), and the numbers you design for.' },
      { title: 'Data model', prompt: 'Tables for tags and the links between tags and items. Tag id versus tag name.' },
      { title: 'API', prompt: 'The calls products make to tag, untag, rename, list and search.' },
      { title: 'Search and counts', prompt: 'How tag search works across products, and how counts stay right.' },
      { title: 'Permissions', prompt: 'Who can see a tag, who can tag an item, and how a product shares its rules.' },
      { title: 'Consistency and trade-offs', prompt: 'Renames, merges, deletes, failures between the service and a product.' },
    ],
    rubric: [
      {
        title: 'Scope',
        points: [
          'Asked whether tags are free text or a managed list, and whether they are per team or global',
          'Gave numbers: reads far outnumber writes, and a typical item has under ten tags',
        ],
      },
      {
        title: 'Data model',
        points: [
          'Stable tag id with the display name as a separate field, so a rename touches one row',
          'A link table keyed by (item type, item id, tag id) with a unique constraint to stop duplicates',
          'Normalised name for matching (lowercase, trimmed) with a unique index per team',
          'Items stay in their own product; the service stores only a reference and the owning team',
        ],
      },
      {
        title: 'Search',
        points: [
          'Index in both directions: tag to items for browse, item to tags for display',
          'Tag-name autocomplete on a prefix index, and tag-to-items search through a search engine fed asynchronously',
          'Cross-product search returns item references that the owning product hydrates, with permission filtered',
        ],
      },
      {
        title: 'Permissions',
        points: [
          'Every query filtered by team; the team id comes from the caller\'s token, never the request body',
          'The product checks that the caller can see the item, the service checks the tag, so a tag name never leaks an item',
        ],
      },
      {
        title: 'Consistency and judgement',
        points: [
          'Counts kept as a denormalised column updated in the same transaction, or recomputed in a background job, with the choice defended',
          'Merge and delete handled as a batch job that re-points links, idempotent and resumable',
          'Search index updated through an event stream, with eventual consistency of a few seconds named as acceptable',
        ],
      },
    ],
    modelAnswer: [
      '**Scope.** I would ask whether tags are free text or picked from a managed list, and whether they are per team. I will assume per team, free text with autocomplete, and a handful of tags per item. Out of scope: tag hierarchies and tag-based automation. Reads (search, display) outnumber writes by a large factor, so I optimise for reads.',
      '**Data model.** A `tags` table: `id`, `team_id`, `name`, `normalised_name`, `created_at`, with a unique index on `(team_id, normalised_name)`. A `tag_links` table: `team_id`, `tag_id`, `item_type`, `item_id`, `created_by`, `created_at`, with a unique key on `(tag_id, item_type, item_id)` plus a second index on `(item_type, item_id)` for the other direction. Links point to the tag by id, so renaming a tag changes one row and nothing else. Items stay in their own product; I only store a reference.',
      '**API.** `POST /items/:type/:id/tags` with a name (creates the tag if needed, idempotent), `DELETE /items/:type/:id/tags/:tagId`, `PATCH /tags/:id` to rename, `GET /tags?prefix=` for autocomplete, `GET /tags/:id/items?cursor=` to browse, and `GET /search?tag=a&tag=b` for AND queries. Pagination is cursor based.',
      '**Search and counts.** Autocomplete uses the prefix index on `normalised_name`. Tag-to-items browse reads the link index. Cross-product and multi-tag search goes to a search engine that is fed by an event stream from link changes, so it is eventually consistent by a few seconds; that is fine for search, and the item page reads the link table directly so it is always right. Counts are a column on `tags` updated in the same transaction as the link, with a nightly job that recomputes to heal any drift.',
      '**Permissions.** The caller\'s team comes from the auth token, and every query is filtered by it. The service never returns item contents, only references, and the owning product decides whether the caller can open the item. Search results are filtered again by the product so a tag cannot reveal that a private item exists.',
      '**Consistency and trade-offs.** Rename is cheap because of ids. Merge and delete re-point or remove up to millions of links, so they run as a resumable background job that is safe to run twice. If a product creates an item and tags it, the two writes are separate; I would have the product tag after create and retry on failure rather than a distributed transaction. I chose eventual search over synchronous indexing to keep tagging instant.',
    ],
    followUps: [
      'A team has one tag on 5 million items and someone deletes it. What happens?',
      'How would you support "tags added in the last hour" across products?',
      'Two users create the tag "Urgent" and "urgent" at the same moment. What wins?',
      'How would you migrate each product\'s existing tags without downtime?',
      'How would you shard this data, and what key would you choose?',
    ],
  },
};

export default drill;
