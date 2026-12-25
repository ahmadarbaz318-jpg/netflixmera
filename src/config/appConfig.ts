export interface SponsorShoutoutConfig {
  label: string;
  title: string;
  description: string;
  ctaLabel: string;
  ctaUrl: string;
}

export const appConfig: {
  showSponsorCard: boolean;
  sponsor: SponsorShoutoutConfig;
} = {
  // Keep 100% ad-free by default; flip to true to show one native Campus Shoutout banner in the feed.
  showSponsorCard: false,
  sponsor: {
    label: 'Campus Shoutout',
    title: 'Annual Indie Film & Short-Doc Fest Submissions Open',
    description:
      'Submit your hostel short films, midnight music sessions, or campus documentaries to be featured on CampusStream.',
    ctaLabel: 'Learn More',
    ctaUrl: 'https://campusstream.app',
  },
};
