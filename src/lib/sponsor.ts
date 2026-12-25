// The one sponsor shown across the site (Sponsor.astro). Set `sponsor` to null to turn every
// placement off, or change the fields and the images in src/assets/sponsor/ to swap it.
import type { ImageMetadata } from 'astro';
import card from '../assets/sponsor/boardui-card.webp';
import logo from '../assets/sponsor/boardui-logo.webp';
import wide from '../assets/sponsor/boardui-wide.webp';

export interface Sponsor {
  name: string;
  /** The affiliate link, exactly as given. */
  url: string;
  title: string;
  /** The title in a few words, for the one-line strip in the viewer. */
  short: string;
  text: string;
  /** Background, dark enough for white text. */
  color: string;
  logo: ImageMetadata;
  /** Product picture for the wide and compact cards. */
  wide: ImageMetadata;
  /** Versions of the grid card; repeats down a long grid alternate between them. */
  cards: {
    title: string;
    color: string;
    picture: ImageMetadata;
    /** Picture width as a share of its frame: its top-left corner shows. */
    zoom: string;
  }[];
}

const title = 'React Design System for Agentic Interfaces';
const blue = '#1f5eff';

export const sponsor: Sponsor | null = {
  name: 'BoardUI',
  url: 'https://boardui.com/?via=5gOHlQ',
  title,
  short: 'React Design System',
  text: 'Unique components, building blocks and 400+ design tokens, designed in Figma.',
  color: blue,
  logo,
  wide,
  cards: [
    { title, color: blue, picture: card, zoom: '150%' },
    { title: 'Building Blocks and 400+ Design Tokens for React', color: '#111827', picture: wide, zoom: '320%' },
  ],
};
