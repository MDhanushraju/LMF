import { Navbar } from '@/components/Navbar';
import { Hero } from '@/components/Hero';
import { BrandStory } from '@/components/BrandStory';
import { TrainingPrograms } from '@/components/TrainingPrograms';
import { Trainers } from '@/components/Trainers';
import { Branches } from '@/components/Branches';
import { Testimonials } from '@/components/Testimonials';
import { MembershipCTA } from '@/components/MembershipCTA';
import { Contact } from '@/components/Contact';
import { Footer } from '@/components/Footer';

export function Home() {
  return (
    <div className="w-full min-h-screen bg-[#0B0B0C] text-white overflow-x-clip">
      <Navbar />
      <main className="w-full overflow-x-clip">
        <Hero />
        <BrandStory />
        <TrainingPrograms />
        <Trainers />
        <Branches />
        <Testimonials />
        <MembershipCTA />
        <Contact />
      </main>
      <Footer />
    </div>
  );
}
