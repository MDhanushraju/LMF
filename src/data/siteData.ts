import luxuryHero from '@/assets/images/luxury-hero.jpg';
import luxuryDumbbells from '@/assets/images/luxury-dumbbells.jpg';
import luxuryConditioning from '@/assets/images/luxury-conditioning.jpg';
import luxuryMachines from '@/assets/images/luxury-machines.jpg';
import luxuryCardio from '@/assets/images/luxury-cardio.jpg';

import type { TrainingProgram } from '@/types';

/**
 * All training disciplines illustrated strictly with cohesive, people-free
 * dark architectural studio imagery (zero real member or branch photos).
 */
export const TRAINING_PROGRAMS: TrainingProgram[] = [
  {
    id: 'strength-training',
    index: '01',
    title: 'Strength Training',
    subtitle: 'Compound Force & Progression',
    description:
      'Power racks, calibrated Olympic barbells, and steel platforms arranged for disciplined strength cycles and progressive overload.',
    focusAreas: ['Compound Lifts', 'Progressive Overload', 'Barbell Platforms'],
    zoneLabel: 'Main Rack Sanctuary',
    image: luxuryHero,
    imageAlt: 'Dark architectural strength corridor with black power racks and crimson lighting',
  },
  {
    id: 'personal-training',
    index: '02',
    title: 'Personal Training',
    subtitle: 'Structured 1:1 Focus',
    description:
      'Dedicated resistance bays supporting tailored coaching plans, technical form execution, and consistent training accountability.',
    focusAreas: ['1:1 Programming', 'Technical Precision', 'Accountability'],
    zoneLabel: 'Machine & Cable Floor',
    image: luxuryMachines,
    imageAlt: 'Symmetrical matte black biomechanical resistance machines under linear LED lighting',
  },
  {
    id: 'weight-loss',
    index: '03',
    title: 'Weight Loss',
    subtitle: 'Metabolic Output & Stamina',
    description:
      'High-output conditioning work pairing commercial treadmills, air bikes, and stair climbers with disciplined resistance training.',
    focusAreas: ['Cardio Output', 'Metabolic Intervals', 'Consistency'],
    zoneLabel: 'Endurance Glass Bay',
    image: luxuryCardio,
    imageAlt: 'Dark concrete cardio zone with matte black treadmills and stair climbers',
  },
  {
    id: 'muscle-building',
    index: '04',
    title: 'Muscle Building',
    subtitle: 'Hypertrophy & Volume',
    description:
      'Heavy diamond-knurled dumbbells, dual cable stacks, and precision biomechanical machines designed for focused muscular development.',
    focusAreas: ['Hypertrophy Splits', 'Heavy Free Weights', 'Time Under Tension'],
    zoneLabel: 'Free-Weight Dumbbell Bay',
    image: luxuryDumbbells,
    imageAlt: 'Heavy matte-black knurled steel dumbbells aligned symmetrically',
  },
  {
    id: 'functional-training',
    index: '05',
    title: 'Functional Training',
    subtitle: 'Mobility & Athletic Control',
    description:
      'Turf lanes, kettlebells, and battle ropes built for core stability, rotational power, joint mobility, and everyday durability.',
    focusAreas: ['Turf Lanes', 'Mobility Work', 'Core Control'],
    zoneLabel: 'Functional Turf Zone',
    image: luxuryConditioning,
    imageAlt: 'Matte black concrete turf conditioning lane with kettlebells and battle ropes',
  },
  {
    id: 'conditioning',
    index: '06',
    title: 'Conditioning',
    subtitle: 'Aerobic Capacity & Grit',
    description:
      'Structured endurance blocks combining curved treadmills, stair climbers, and interval work to elevate overall work capacity.',
    focusAreas: ['Stair Climbers', 'Interval Blocks', 'Work Capacity'],
    zoneLabel: 'Conditioning Deck',
    image: luxuryCardio,
    imageAlt: 'Luxury dark cardio conditioning deck with crimson baseboard accent',
  },
];

export const HERO_MEDIA = luxuryHero;
export const BRAND_STORY_IMAGE = luxuryConditioning;
export const BRAND_STORY_SECONDARY_IMAGE = luxuryDumbbells;
export const CTA_BG_IMAGE = luxuryDumbbells;
