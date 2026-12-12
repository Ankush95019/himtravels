import { Hero } from '@/components/home/Hero';
import { TrustBar } from '@/components/home/TrustBar';
import { PopularRoutes } from '@/components/home/PopularRoutes';
import { WhyGiriCab } from '@/components/home/WhyGiriCab';
import { VehicleShowcase } from '@/components/home/VehicleShowcase';
import { HowItWorks } from '@/components/home/HowItWorks';
import { RoadStatus } from '@/components/home/RoadStatus';
import { Testimonials } from '@/components/home/Testimonials';
import { Faq } from '@/components/home/Faq';
import { CtaBand } from '@/components/home/CtaBand';
import { Reveal } from '@/components/ui/Reveal';

export default function HomePage() {
  return (
    <>
      <Hero />
      <Reveal delay={0.05} y={10}>
        <TrustBar />
      </Reveal>
      <PopularRoutes />
      <WhyGiriCab />
      <VehicleShowcase />
      <RoadStatus />
      <HowItWorks />
      <Testimonials />
      <Faq />
      <CtaBand />
    </>
  );
}
