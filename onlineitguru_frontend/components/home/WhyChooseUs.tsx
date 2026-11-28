import React from 'react';
import { Headphones, GraduationCap, Calendar, Video, Cloud, MonitorCloud } from 'lucide-react';
import { useHomeStore } from '@/store/homeStore';
import type { Feature } from '@/store/homeStore';

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Headphones,
  GraduationCap,
  Calendar,
  Video,
  MonitorCloud,
  Cloud,
};

function SectionHeader({ badge, title, subtitle }: { badge: string; title: string; subtitle: string }) {
  return (
    <div className="text-center mb-16">
      <span className="inline-block px-4 py-1.5 mb-4 text-sm font-semibold text-purple-600 bg-purple-100 border border-purple-200 rounded-full">
        {badge}
      </span>
      <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-4">{title}</h2>
      <p className="text-gray-500 max-w-2xl mx-auto text-lg">{subtitle}</p>
    </div>
  );
}

function FeatureCard({ icon, title, description, gradient = 'from-purple-500 to-blue-500' }: Feature) {
  const IconComponent = typeof icon === 'string' ? (iconMap[icon] || Headphones) : (icon || Headphones);

  return (
    <div className="relative group cursor-pointer">
      <div className="relative h-full p-8 rounded-3xl bg-white border border-gray-100 overflow-hidden transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl hover:shadow-purple-500/20">
        <div
          className="absolute inset-0 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-r from-transparent via-purple-500/10 to-transparent group-hover:animate-[shimmer_2s_infinite]"
        />
        <div className={`absolute -inset-1 bg-gradient-to-r ${gradient} rounded-3xl blur-xl opacity-0 group-hover:opacity-20 transition-opacity duration-500`} />

        <div className="relative z-10">
          <div
            className={`inline-flex p-4 rounded-2xl bg-gradient-to-br ${gradient} mb-6 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6`}
          >
            <IconComponent className="w-7 h-7 text-white" />
          </div>

          <h3 className="text-xl font-bold text-gray-900 mb-3 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-purple-600 group-hover:to-purple-400 transition-all duration-300">
            {title}
          </h3>
          <p className="text-gray-500 leading-relaxed group-hover:text-gray-600 transition-colors duration-300">
            {description}
          </p>
        </div>

        <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-br ${gradient} opacity-5 rounded-bl-full transform translate-x-8 -translate-y-8 group-hover:opacity-10 transition-opacity duration-500`} />
      </div>
    </div>
  );
}

export default function WhyChooseUs() {
  const features = useHomeStore.getState().features; 

  return (
    <section className="relative py-24 px-6 bg-gray-50">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <SectionHeader
          badge="Why Choose Us"
          title="Everything You Need to Succeed"
          subtitle="Our comprehensive platform provides all the tools and support you need to master new skills and advance your career."
        />
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <FeatureCard key={index} {...feature} />
          ))}
        </div>
      </div>
    </section>
  );
}
