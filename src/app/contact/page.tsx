'use client';

import { useEffect, useRef, useState } from 'react';
import { Phone, Mail, MapPin, Clock } from 'lucide-react';
import { console } from 'inspector/promises';

type GoogleRecaptcha = {
  ready: (callback: () => void) => void;
  reset: (widgetId: number) => void;
  render: (
    container: HTMLElement,
    options: { sitekey: string; callback: (token: string) => void; 'expired-callback': () => void }
  ) => number;
};

declare global {
  interface Window {
    grecaptcha?: GoogleRecaptcha;
  }
}

let recaptchaScriptPromise: Promise<void> | undefined;

function loadRecaptchaScript(): Promise<void> {
  if (window.grecaptcha) return Promise.resolve();
  if (recaptchaScriptPromise) return recaptchaScriptPromise;

  recaptchaScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://www.google.com/recaptcha/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.onload = () => window.grecaptcha ? resolve() : reject(new Error('reCAPTCHA failed to load'));
    script.onerror = () => reject(new Error('reCAPTCHA failed to load'));
    document.head.appendChild(script);
  });

  return recaptchaScriptPromise;
}

const emptyForm = {
  name: '',
  email: '',
  phone: '',
  subject: '',
  message: '',
  type: 'general',
  website: '' // Honeypot field
};

const inputCls = 'w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500';
const labelCls = 'block text-sm font-medium text-gray-700 mb-2';

export default function ContactPage() {
  const [formData, setFormData] = useState(emptyForm);
  const [submitted, setSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [captcha, setCaptcha] = useState<string | null>(null);
  const captchaContainerRef = useRef<HTMLDivElement>(null);
  const captchaWidgetId = useRef<number | null>(null);

  useEffect(() => {
    const sitekey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;
    console.log('reCAPTCHA site key:', sitekey);
    if (!sitekey || submitted) return;

    let active = true;
    loadRecaptchaScript()
      .then(() => {
        window.grecaptcha?.ready(() => {
          if (active && captchaContainerRef.current && captchaWidgetId.current === null) {
            captchaWidgetId.current = window.grecaptcha!.render(captchaContainerRef.current, {
              sitekey,
              callback: setCaptcha,
              'expired-callback': () => setCaptcha(null),
            });
          }
        });
      })
      .catch(() => setError('Unable to load reCAPTCHA. Please refresh the page and try again.'));

    return () => {
      active = false;
      captchaWidgetId.current = null;
      setCaptcha(null);
    };
  }, [submitted]);

  // Client-side suspicious content detection
  const isSuspiciousContent = (text: string): boolean => {
    if (text.length < 8) return false;
    const hasMixedRandomCase = /[a-z].*[A-Z]|[A-Z].*[a-z]/.test(text) && !/\s/.test(text);
    const noVowels = !/[aeiouAEIOU]/.test(text);
    const consecutiveConsonants = /[bcdfghjklmnpqrstvwxyz]{4,}/i.test(text);
    return hasMixedRandomCase && (noVowels || consecutiveConsonants);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (formData.name.length < 2 || formData.subject.length < 3 || formData.message.length < 10) {
      setError('Please fill in all fields properly.');
      return;
    }
    if (isSuspiciousContent(formData.name) || isSuspiciousContent(formData.subject)) {
      setError('Invalid content detected in form fields.');
      return;
    }
    if (!captcha) {
      setError('Please tick "I\'m not a robot".');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, captchaToken: captcha }),
      });
      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Failed to submit form');
      }

      setSubmitted(true);
      setFormData(emptyForm);
    } catch (err: any) {
      console.error('Error submitting form:', err);
      setError(err.message || 'Failed to send message. Please try again.');
    } finally {
      setIsLoading(false);
      setCaptcha(null);
      if (captchaWidgetId.current !== null) {
        window.grecaptcha?.reset(captchaWidgetId.current);
      }
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="max-w-md w-full bg-white rounded-lg shadow-lg p-8 text-center">
          <h2 className="text-2xl font-bold mb-4">Message Sent!</h2>
          <p className="text-gray-600 mb-6">
            Thank you for contacting us. We'll get back to you within 24 hours.
          </p>
          <button
            onClick={() => setSubmitted(false)}
            className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700"
          >
            Send Another Message
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <section className="bg-gradient-to-br from-blue-900 via-blue-700 to-teal-600 text-white py-16">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-4xl font-bold mb-4">Contact Us</h1>
          <p className="text-xl">We're here to help you find the right auto parts</p>
        </div>
      </section>

      <div className="container mx-auto px-4 py-12">
        <div className="grid lg:grid-cols-2 gap-12">
          {/* Contact Information */}
          <div>
            <h2 className="text-3xl font-bold mb-8">Get in Touch</h2>

            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <div className="bg-blue-100 p-3 rounded-lg">
                  <Phone className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg">Phone</h3>
                  <p className="text-gray-600">Call us for immediate assistance</p>
                  <a href="tel:1-876-393-9151" className="text-blue-600 hover:text-blue-800 font-semibold">
                    1-876-393-9151
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="bg-green-100 p-3 rounded-lg">
                  <Mail className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg">Email</h3>
                  <p className="text-gray-600">Send us a message anytime</p>
                  <a href="mailto:support@partsfinda.com" className="text-blue-600 hover:text-blue-800 font-semibold">
                    support@partsfinda.com
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="bg-orange-100 p-3 rounded-lg">
                  <MapPin className="w-6 h-6 text-orange-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg">Location</h3>
                  <p className="text-gray-600">Serving all of Jamaica</p>
                  <p className="text-gray-800 font-semibold">Kingston, Jamaica</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="bg-purple-100 p-3 rounded-lg">
                  <Clock className="w-6 h-6 text-purple-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg">Business Hours</h3>
                  <div className="text-gray-600 space-y-1">
                    <p>Monday - Friday: 8:00 AM - 6:00 PM</p>
                    <p>Saturday: 9:00 AM - 4:00 PM</p>
                    <p>Sunday: Closed</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 bg-white rounded-lg shadow-lg p-6">
              <h3 className="font-bold text-lg mb-4">Quick Actions</h3>
              <div className="space-y-3">
                <a href="/request-part" className="block w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 text-center">
                  Request a Part
                </a>
                <a href="/auth/seller-register" className="block w-full bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700 text-center">
                  Become a Seller
                </a>
                <a href="/marketplace" className="block w-full bg-gray-600 text-white py-3 px-4 rounded-lg hover:bg-gray-700 text-center">
                  Browse Parts
                </a>
              </div>
            </div>
          </div>

          {/* Contact Form */}
          <div className="bg-white rounded-lg shadow-lg p-8">
            <h2 className="text-2xl font-bold mb-6">Send us a Message</h2>

            {error && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Honeypot: bots fill this, users don't see it */}
              <div className="hidden" aria-hidden="true">
                <label htmlFor="website">Website</label>
                <input type="text" id="website" name="website" value={formData.website}
                  onChange={handleChange} tabIndex={-1} autoComplete="off" />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="name" className={labelCls}>Name *</label>
                  <input type="text" id="name" name="name" required minLength={2} maxLength={100}
                    value={formData.name} onChange={handleChange} className={inputCls} />
                </div>
                <div>
                  <label htmlFor="email" className={labelCls}>Email *</label>
                  <input type="email" id="email" name="email" required
                    value={formData.email} onChange={handleChange} className={inputCls} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="phone" className={labelCls}>Phone</label>
                  <input type="tel" id="phone" name="phone" placeholder="876-XXX-XXXX"
                    value={formData.phone} onChange={handleChange} className={inputCls} />
                </div>
                <div>
                  <label htmlFor="type" className={labelCls}>Inquiry Type</label>
                  <select id="type" name="type" value={formData.type} onChange={handleChange} className={inputCls}>
                    <option value="general">General Inquiry</option>
                    <option value="parts">Parts Question</option>
                    <option value="seller">Seller Support</option>
                    <option value="technical">Technical Support</option>
                    <option value="billing">Billing Question</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="subject" className={labelCls}>Subject *</label>
                <input type="text" id="subject" name="subject" required minLength={3} maxLength={200}
                  value={formData.subject} onChange={handleChange} className={inputCls} />
              </div>

              <div>
                <label htmlFor="message" className={labelCls}>Message *</label>
                <textarea id="message" name="message" required rows={5} minLength={10} maxLength={5000}
                  placeholder="Tell us how we can help you..."
                  value={formData.message} onChange={handleChange} className={inputCls} />
              </div>

              <div ref={captchaContainerRef} />

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-blue-600 text-white py-3 px-6 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          </div>
        </div>

        {/* FAQ Section */}
        <div className="mt-16">
          <h2 className="text-3xl font-bold text-center mb-12">Frequently Asked Questions</h2>
          <div className="grid md:grid-cols-2 gap-8">
            {[
              ['How do I request a part?', 'Simply visit our "Request a Part" page, fill out the form with your vehicle details and part requirements, and our network of sellers will provide you with quotes.'],
              ['How do I become a seller?', 'Click "Become a Seller" and fill out the registration form. We\'ll verify your business and you can start listing parts immediately.'],
              ['Is there a fee to use PartsFinda?', 'Browsing and requesting parts is free for buyers. Sellers have different subscription plans with various features and benefits.'],
              ['How do payments work?', 'Buyers and sellers arrange payment and shipping directly. We provide the platform to connect you with trusted sellers.'],
            ].map(([q, a]) => (
              <div key={q} className="bg-white rounded-lg shadow p-6">
                <h3 className="font-bold text-lg mb-3">{q}</h3>
                <p className="text-gray-600">{a}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
