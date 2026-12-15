import { Hero } from '@/components/home/Hero';
import { TrustBar } from '@/components/home/TrustBar';
import { PopularRoutes } from '@/components/home/PopularRoutes';
import { ScrollRoad } from '@/components/ui/ScrollRoad';
import { WhyGiriCab } from '@/components/home/WhyGiriCab';
import { VehicleShowcase } from '@/components/home/VehicleShowcase';
import { HowItWorks } from '@/components/home/HowItWorks';
import { RoadStatus } from '@/components/home/RoadStatus';
import { Testimonials } from '@/components/home/Testimonials';
import { Faq } from '@/components/home/Faq';
import { CtaBand } from '@/components/home/CtaBand';
import { RouteTicker } from '@/components/home/RouteTicker';
import { BackToTop } from '@/components/ui/BackToTop';

export default function HomePage() {
  return (
    <>
      <Hero />
      <RouteTicker />
      <TrustBar />
      <PopularRoutes />
      <ScrollRoad />
      <WhyGiriCab />
      <VehicleShowcase />
      <RoadStatus />
      <HowItWorks />
      <Testimonials />
      <Faq />
      <CtaBand />
      <BackToTop />
    </>
  );
}
