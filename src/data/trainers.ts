import alexImg from '@/assets/images/demo-trainers/alex-morgan.jpg';
import danielImg from '@/assets/images/demo-trainers/daniel-carter.jpg';
import ryanImg from '@/assets/images/demo-trainers/ryan-mitchell.jpg';
import type { Trainer } from '@/types';

/**
 * Exactly THREE demonstration profiles for UI presentation.
 * These are NOT actual LMF employees or customers.
 */
export const DEMO_TRAINERS: Trainer[] = [
  {
    id: 'alex-morgan',
    index: '01',
    name: 'Alex Morgan',
    role: 'Fitness Trainer',
    specialization: 'Strength & Conditioning',
    tagline: 'Structured strength progression and work capacity.',
    bio: 'Demonstration profile illustrating a strength and conditioning coaching focus — structured barbell cycles, progressive overload, and athletic conditioning.',
    focusPillars: ['Barbell Strength', 'Athletic Conditioning', 'Progressive Overload'],
    image: alexImg,
    isDemoProfile: true,
  },
  {
    id: 'daniel-carter',
    index: '02',
    name: 'Daniel Carter',
    role: 'Personal Trainer',
    specialization: 'Muscle Building',
    tagline: 'Precision hypertrophy and biomechanical execution.',
    bio: 'Demonstration profile illustrating a personal training and hypertrophy coaching focus — targeted muscle-building splits, form execution, and consistent accountability.',
    focusPillars: ['Hypertrophy Splits', '1:1 Accountability', 'Machine & Free-Weight Form'],
    image: danielImg,
    isDemoProfile: true,
  },
  {
    id: 'ryan-mitchell',
    index: '03',
    name: 'Ryan Mitchell',
    role: 'Fitness Coach',
    specialization: 'Functional Training',
    tagline: 'Mobility, durability, and real-world movement.',
    bio: 'Demonstration profile illustrating a functional training coaching focus — joint mobility, core stability, cable work, and everyday athletic performance.',
    focusPillars: ['Mobility & Control', 'Core Stability', 'Functional Movement'],
    image: ryanImg,
    isDemoProfile: true,
  },
];
