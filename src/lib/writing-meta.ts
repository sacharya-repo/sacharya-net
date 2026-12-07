import type { CollectionEntry } from 'astro:content';
import { getWritingSeries } from '../data/writing-series';

export type WritingEntry = CollectionEntry<'writing'>;
export type WritingData = WritingEntry['data'];

export function writingPubDate(data: WritingData): Date {
  const value = data.pubDate ?? data.date;
  if (!value) {
    throw new Error('Writing entry is missing pubDate or date.');
  }
  return value;
}

export function writingDescription(data: WritingData): string {
  const value = data.description ?? data.summary;
  if (!value) {
    throw new Error('Writing entry is missing description or summary.');
  }
  return value;
}

export function writingReadingTime(data: WritingData): string {
  const value = data.readingTime ?? data.readTime;
  if (!value) {
    throw new Error('Writing entry is missing readingTime or readTime.');
  }
  return value;
}

export function writingSourceUrl(data: WritingData): string | undefined {
  return data.sourceUrl ?? data.externalUrl;
}

export function writingSubtitle(data: WritingData): string | undefined {
  return data.subtitle;
}

export function writingAuthor(data: WritingData): string | undefined {
  return data.author;
}

export function writingSeriesLabel(data: WritingData): string | undefined {
  if (!data.series || data.seriesPart == null) return undefined;
  const series = getWritingSeries(data.series);
  if (!series) return undefined;
  return `${series.name} · Part ${data.seriesPart}`;
}

export function writingExternalLabel(url: string): string {
  let host = '';
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return 'Original publication';
  }
  if (host === 'medium.com' || host.endsWith('.medium.com')) return 'Published on Medium';
  if (host === 'substack.com' || host.endsWith('.substack.com')) return 'Published on Substack';
  return 'Original publication';
}