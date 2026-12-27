export type BranchId = 'kammanahalli' | 'hrbr';

export interface Trainer {
  id: string;
  index: string;
  name: string;
  role: string;
  specialization: string;
  tagline: string;
  bio: string;
  focusPillars: string[];
  image: string;
  isDemoProfile: true;
}

export interface BranchPhoto {
  src: string;
  alt: string;
  caption: string;
  zone: string;
}

export interface Branch {
  id: BranchId;
  index: string;
  name: string;
  badge?: string;
  address: string;
  shortAddress: string;
  cityLine: string;
  hours: string;
  phone: string;
  phoneHref: string;
  rating: string;
  mapsUrl: string;
  whatsappUrl: string;
  description: string;
  heroImage: string;
  highlights: string[];
  photos: BranchPhoto[];
}

export interface Testimonial {
  id: string;
  index: string;
  label: string;
  rating: number;
  time: string;
  branch: 'North Club' | 'East Club';
  text: string;
}

export interface TrainingProgram {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  description: string;
  focusAreas: string[];
  zoneLabel: string;
  image: string;
  imageAlt: string;
}

export interface GalleryItem {
  id: string;
  src: string;
  alt: string;
  title: string;
  category: 'Strength' | 'Equipment' | 'Cardio' | 'Interiors';
  branch: 'Kammanahalli' | 'HRBR' | 'Studio';
  aspect: 'portrait' | 'landscape' | 'square' | 'tall';
}
