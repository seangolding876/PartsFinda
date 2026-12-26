'use client';

import { useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';

function GoogleSuccessInner() {
  const searchParams = useSearchParams();

  useEffect(() => {
    const dataParam = searchParams.get('data');
    const to = searchParams.get('to') || '/my-requests';

    if (dataParam) {
      try {
        const json = JSON.parse(atob(dataParam.replace(/-/g, '+').replace(/_/g, '/')));
        localStorage.setItem('authData', JSON.stringify(json));
        window.dispatchEvent(new CustomEvent('authChange'));
      } catch (e) {
        console.error('Failed to parse auth data:', e);
        window.location.href = '/auth/login?error=google_auth_failed';
        return;
      }
    }

    window.location.href = to;
  }, [searchParams]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <h2 className="text-xl font-semibold">Signing you in...</h2>
        <p className="text-gray-600 text-sm mt-1">Please wait</p>
      </div>
    </div>
  );
}

export default function GoogleSuccessPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">Loading...</div>}>
      <GoogleSuccessInner />
    </Suspense>
  );
}