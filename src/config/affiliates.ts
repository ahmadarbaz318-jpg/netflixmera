export interface AffiliateProduct {
  id: string;
  title: string;
  tagline: string;
  priceLabel: string;
  imageUrl: string;
  affiliateUrl: string;
  platform: 'Amazon' | 'Flipkart' | string;
}

export const SHOW_AFFILIATE_GEAR = true;

export const AFFILIATE_GEAR: AffiliateProduct[] = [
  {
    id: 'mini-cinema-projector',
    title: 'Compact 1080p Mini Projector',
    tagline: 'Turns any blank hostel wall into a 100-inch midnight theater.',
    priceLabel: '₹6,499',
    imageUrl: '/src/assets/images/gear_mini_projector_1798224304487.jpg',
    affiliateUrl: 'https://www.amazon.in/s?k=portable+mini+projector+1080p',
    platform: 'Amazon',
  },
  {
    id: 'wireless-anc-headphones',
    title: 'Studio Over-Ear ANC Headphones',
    tagline: 'Block out corridor noise for late-night thrillers & lo-fi sessions.',
    priceLabel: '₹3,999',
    imageUrl: '/src/assets/images/gear_anc_headphones_1798224303409.jpg',
    affiliateUrl: 'https://www.flipkart.com/search?q=wireless+anc+headphones',
    platform: 'Flipkart',
  },
  {
    id: 'ambient-bias-lightbar',
    title: 'Smart Ambient Screen Light Bar',
    tagline: 'Warm bias lighting to cut eye strain during late-night binges.',
    priceLabel: '₹1,799',
    imageUrl: '/src/assets/images/gear_ambient_lightbar_1798224305360.jpg',
    affiliateUrl: 'https://www.amazon.in/s?k=monitor+light+bar+ambient+rgb',
    platform: 'Amazon',
  },
];
