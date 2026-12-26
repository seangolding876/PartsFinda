'use client';

import { useEffect, useRef, useState } from 'react';
import { X, Play } from 'lucide-react';
import { hasSeenOnboarding, markOnboardingSeen } from '@/lib/onboarding';

export default function OnboardingModal() {
  const [show, setShow] = useState(false);
  const [playing, setPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    // First visit check — sirf client pe
    if (!hasSeenOnboarding()) {
      // Thoda delay — page settle hone do
      const t = setTimeout(() => setShow(true), 800);
      return () => clearTimeout(t);
    }
  }, []);

  const close = () => {
    setShow(false);
    setPlaying(false);
    videoRef.current?.pause();
    markOnboardingSeen(); // dobara nahi dikhega
  };

  const skip = () => {
    close();
  };

  if (!show) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
      onClick={close}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h2 className="text-xl font-bold text-gray-900">
            Welcome to PartsFinda 👋
          </h2>
          <button
            onClick={close}
            className="p-1 rounded hover:bg-gray-100"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Video */}
        <div className="relative bg-black aspect-video">
          {!playing ? (
            <button
              onClick={() => {
                setPlaying(true);
                setTimeout(() => videoRef.current?.play(), 50);
              }}
              className="absolute inset-0 flex items-center justify-center group"
              aria-label="Play video"
            >
              <img
                src="/videos/how-it-works-poster.jpg"
                alt="How PartsFinda works"
                className="absolute inset-0 w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
              />
              <span className="relative bg-white/90 group-hover:bg-white rounded-full p-5 transition">
                <Play className="w-10 h-10 text-blue-700 fill-blue-700" />
              </span>
            </button>
          ) : (
            <video
              ref={videoRef}
              src="/videos/how-it-works.mp4"
              controls
              autoPlay
              playsInline
              className="w-full h-full"
              onEnded={close}
            />
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 flex items-center justify-between gap-4 bg-gray-50">
          <p className="text-sm text-gray-600">
            In 60 seconds, see how buyers get quotes and sellers reply.
          </p>
          <button
            onClick={skip}
            className="px-4 py-2 text-sm font-semibold text-gray-700 hover:text-gray-900"
          >
            Skip
          </button>
        </div>
      </div>
    </div>
  );
}