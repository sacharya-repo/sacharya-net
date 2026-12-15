/**
 * Catalog of multi-part essays.
 *
 * Forthcoming parts live here only. Do not add a public essay file, route, or
 * publication date until that part is actually published.
 *
 * To publish a later part:
 * 1. Add `src/content/writing/<slug>.mdx` with `series` and `seriesPart`.
 * 2. Set that part's `status` to `published` and add its `slug` below.
 */

export type WritingSeriesPart = {
  part: number;
  title: string;
  status: 'published' | 'forthcoming';
  slug?: string;
};

export type WritingSeries = {
  name: string;
  slug: string;
  author: string;
  description: string;
  parts: readonly WritingSeriesPart[];
};

export const writingSeriesCatalog: Record<string, WritingSeries> = {
  'healthcare-in-the-agentic-era': {
    name: 'Healthcare in the Agentic Era',
    slug: 'healthcare-in-the-agentic-era',
    author: 'Shantanu Acharya',
    description:
      'Exploring the intersection of healthcare enterprise architecture, interoperability, semantic infrastructure, contextual intelligence and governed AI autonomy, with a focus on healthcare affordability, quality and experience.',
    parts: [
      {
        part: 1,
        title: 'Beyond FHIR: From Healthcare Interoperability to Contextual Intelligence',
        status: 'published',
        slug: 'beyond-fhir-contextual-intelligence',
      },
      {
        part: 2,
        title: 'The Missing Semantic Layer in Healthcare AI',
        status: 'published',
        slug: 'missing-semantic-layer-healthcare-ai',
      },
      {
        part: 3,
        title: 'Can AI Agents Bend the Cost-of-Care Curve?',
        status: 'forthcoming',
      },
      {
        part: 4,
        title: 'The Economics of Context: The Hidden Cost of Fragmented Healthcare Intelligence',
        status: 'forthcoming',
      },
    ],
  },
};

export function getWritingSeries(slug: string): WritingSeries | undefined {
  return writingSeriesCatalog[slug];
}

export function allWritingSeries(): WritingSeries[] {
  return Object.values(writingSeriesCatalog);
}
