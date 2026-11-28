import { Suspense } from 'react';
import EnrollCheckoutForm from '@/components/courses/EnrollCheckoutForm';

export const metadata = {
  title: 'Course Enrollment | OnlineITGuru',
  description: 'Secure checkout and course enrollment page.',
};

export default function EnrollPage() {
  return (
    <div className="min-h-screen bg-slate-50 pt-25 pb-0">
      <Suspense fallback={
        <div className="max-w-7xl mx-auto px-4 py-30 flex flex-col items-center justify-center space-y-4">
          <div className="w-10 h-10 border-4 border-[#1f4a9b] border-t-transparent rounded-full animate-spin"></div>
          <p className="text-slate-500 font-medium text-sm">Preparing checkout details...</p>
        </div>
      }>
        <EnrollCheckoutForm />
      </Suspense>
    </div>
  );
}
