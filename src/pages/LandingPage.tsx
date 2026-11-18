import React from 'react';
import { Navbar } from '../components/landing/Navbar.tsx';
import { HeroSection } from '../components/landing/HeroSection.tsx';
import { AboutSection } from '../components/landing/AboutSection.tsx';
import { FeaturesSection } from '../components/landing/FeaturesSection.tsx';
import { HowItWorksSection } from '../components/landing/HowItWorksSection.tsx';
import { ComparisonSection } from '../components/landing/ComparisonSection.tsx';
import { BengaluruSection } from '../components/landing/BengaluruSection.tsx';
import { TestimonialsSection } from '../components/landing/TestimonialsSection.tsx';
import { CTASection } from '../components/landing/CTASection.tsx';
import { Footer } from '../components/landing/Footer.tsx';
import type { AuthUser } from '../context/AuthContext.tsx';
import type { AppRoutePath } from '../utils/router.ts';

interface LandingPageProps {
  user: AuthUser | null;
  onNavigate: (path: AppRoutePath) => void;
  onLogout: () => Promise<void>;
}

export const LandingPage: React.FC<LandingPageProps> = ({ user, onNavigate, onLogout }) => {
  return (
    <div className="min-h-screen w-full bg-[#07111F] text-[#F8FAFC] flex flex-col">
      <Navbar user={user} onNavigate={onNavigate} onLogout={onLogout} />

      <main className="flex-1 pt-16">
        <HeroSection isAuthenticated={Boolean(user)} onNavigate={onNavigate} />
        <AboutSection />
        <FeaturesSection />
        <HowItWorksSection />
        <ComparisonSection />
        <BengaluruSection />
        <TestimonialsSection />
        <CTASection isAuthenticated={Boolean(user)} onNavigate={onNavigate} />
      </main>

      <Footer onNavigate={onNavigate} />
    </div>
  );
};
