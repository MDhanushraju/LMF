import luxuryHero from '@/assets/images/luxury-hero.jpg';
import luxuryDumbbells from '@/assets/images/luxury-dumbbells.jpg';
import luxuryConditioning from '@/assets/images/luxury-conditioning.jpg';
import luxuryMachines from '@/assets/images/luxury-machines.jpg';
import luxuryCardio from '@/assets/images/luxury-cardio.jpg';

import type { Branch } from '@/types';

/**
 * Demonstration branch & contact metadata for the concept redesign.
 * Keeps brand identity while avoiding private real-world contact details.
 */
export const BRAND_CONTACT = {
  brandName: 'LMF',
  fullName: 'Leon Maestro De Fitness',
  established: '2012',
  experienceYears: '12+',
  email: 'hello@lmf-club-demo.example',
  phoneDisplay: '+91 00000 00000',
  phoneHref: '#contact',
  hours: '5 AM – 10 PM',
  googleRatingOverall: 'Demo',
  instagramUrl: 'https://www.instagram.com/',
  instagramHandle: '@lmf.demo.club',
  facebookUrl: 'https://www.facebook.com/',
  whatsappGeneralUrl: '#contact',
};

export const BRANCHES: Branch[] = [
  {
    id: 'kammanahalli',
    index: '01',
    name: 'North Club',
    badge: 'Demo Location',
    address: 'Sample Strength District, Suite 01, Bengaluru, Karnataka (Demo Address)',
    shortAddress: 'Sample Strength District, Suite 01',
    cityLine: 'Bengaluru (Demo Location)',
    hours: '5 AM – 10 PM',
    phone: '+91 00000 00000',
    phoneHref: '#contact',
    rating: 'Demo',
    mapsUrl: '#locations',
    whatsappUrl: '#contact',
    description:
      'Demonstration flagship club concept — showcasing matte-black strength racks, calibrated free weights, dedicated turf lanes, and focused architectural lighting.',
    heroImage: luxuryHero,
    highlights: [
      'Commercial Power Rack Corridor',
      'Heavy Knurled Dumbbell Bay',
      'Functional Turf & Kettlebell Lane',
      'Low-Glare Architectural Lighting',
    ],
    photos: [
      {
        src: luxuryDumbbells,
        alt: 'Heavy matte-black dumbbells on dark commercial rack',
        caption: 'Free-Weight Concept',
        zone: 'Dumbbells',
      },
      {
        src: luxuryConditioning,
        alt: 'Black concrete functional turf conditioning lane',
        caption: 'Functional Turf Zone',
        zone: 'Turf Zone',
      },
      {
        src: luxuryMachines,
        alt: 'Symmetrical dark resistance machine zone',
        caption: 'Machine Zone',
        zone: 'Machines',
      },
    ],
  },
  {
    id: 'hrbr',
    index: '02',
    name: 'East Club',
    badge: 'Demo Location',
    address: 'Sample Athletic Avenue, Block 02, Bengaluru, Karnataka (Demo Address)',
    shortAddress: 'Sample Athletic Avenue, Block 02',
    cityLine: 'Bengaluru (Demo Location)',
    hours: '5 AM – 10 PM',
    phone: '+91 00000 00000',
    phoneHref: '#contact',
    rating: 'Demo',
    mapsUrl: '#locations',
    whatsappUrl: '#contact',
    description:
      'Demonstration secondary club concept — engineered with biomechanical resistance machines, full cardio glass bay, and clean open spacing for uninterrupted sessions.',
    heroImage: luxuryMachines,
    highlights: [
      'Biomechanical Machine Suite',
      'Glass-Front Cardio & Stair Bay',
      'Dedicated Cable & Pulley Stations',
      'Minimalist Obsidian Interior',
    ],
    photos: [
      {
        src: luxuryCardio,
        alt: 'Dark cardio bay with treadmills and stair climbers',
        caption: 'Cardio & Endurance Bay',
        zone: 'Cardio',
      },
      {
        src: luxuryHero,
        alt: 'Dark architectural power rack floor',
        caption: 'Strength Sanctuary',
        zone: 'Strength',
      },
      {
        src: luxuryDumbbells,
        alt: 'Precision steel dumbbells with crimson accent light',
        caption: 'Free-Weight Zone',
        zone: 'Free Weights',
      },
    ],
  },
];
