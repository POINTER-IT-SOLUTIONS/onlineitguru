"use client";

import React from 'react';
import { Clock, Video, Award } from 'lucide-react';
import SectionHeader from '@/components/ui/SectionHeader';
import ContactForm from '@/components/contact/ContactForm';

const benefits = [
  {
    icon: Clock,
    title: 'Response within 2 hours',
    description: 'Our team is available 24/7 to assist you',
    color: 'bg-purple-500/20',
    iconColor: 'text-purple-400'
  },
  {
    icon: Video,
    title: 'Free Demo Session',
    description: 'Experience our teaching before you commit',
    color: 'bg-blue-500/20',
    iconColor: 'text-blue-400'
  },
  {
    icon: Award,
    title: '100% Placement Assistance',
    description: "We're with you till you succeed",
    color: 'bg-green-500/20',
    iconColor: 'text-green-400'
  },
];

export default function HomeContact() {
  return (
    <section className="relative py-24 px-4 sm:px-6 bg-[#020617] overflow-hidden">
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-600/5 blur-[120px] rounded-full" />
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-purple-600/5 blur-[120px] rounded-full" />

      <div className="max-w-7xl mx-auto px-0 sm:px-6 lg:px-8 relative z-10">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <SectionHeader
              badge="Get Started"
              title={<>Ready to Transform <span className="bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">Your Career?</span></>}
              subtitle="Take the first step towards your dream career. Our counselors are here to guide you."
              align="left"
            />

            <div className="space-y-8 mt-10">
              {benefits.map((benefit, index) => (
                <div
                  key={index}
                  className="flex items-start gap-5 group"
                >
                  <div className={`w-14 h-14 rounded-2xl ${benefit.color} flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-110 duration-300`}>
                    <benefit.icon className={`w-7 h-7 ${benefit.iconColor}`} aria-hidden="true" />
                  </div>
                  <div>
                    <h4 className="text-white font-bold text-xl mb-1 font-inter">{benefit.title}</h4>
                    <p className="text-slate-400 text-base font-inter">{benefit.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <ContactForm showTitle={true} showCourseSelect={false} source="home" />
        </div>
      </div>
    </section>
  );
}
