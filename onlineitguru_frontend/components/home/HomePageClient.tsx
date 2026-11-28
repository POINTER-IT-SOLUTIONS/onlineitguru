"use client";

import { useEffect } from "react";
import Hero from "@/components/home/Hero";
import MyEnrolledCourses from "@/components/home/MyEnrolledCourses";
import WhyChooseUs from "@/components/home/WhyChooseUs";
import FeaturedCourses from "@/components/home/FeaturedCourses";
import { useHomeStore } from "@/store/homeStore";
import { useAuthStore } from "@/store/auth-store";

import LearningPath from "@/components/home/LearningPath";
import CorporateTraining from "@/components/home/CorporateTraining";
import ExpertTrainers from "@/components/home/ExpertTrainers";
import PlacementModule from "@/components/home/PlacementModule";
import Testimonials from "@/components/home/Testimonials";
import HomeContact from "@/components/home/HomeContact";
import CTASection from "@/components/home/CTASection";

export default function HomePageClient() {
  const fetchAll = useHomeStore((state) => state.fetchAll);
  const fetchEnrollments = useHomeStore((state) => state.fetchEnrollments);
  const { user } = useAuthStore();

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAll();
    }, 100);
    return () => clearTimeout(timer);
  }, [fetchAll]);

  useEffect(() => {
    if (user) {
      const timer = setTimeout(() => {
        fetchEnrollments();
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [user, fetchEnrollments]);

  return (
    <main className="min-h-screen">
      <Hero />
      <WhyChooseUs />
      <FeaturedCourses />
      <LearningPath />
      <CorporateTraining />
      <ExpertTrainers />
      <PlacementModule theme="light" />
      <Testimonials />
      <HomeContact />
      <CTASection />
    </main>
  );
}
