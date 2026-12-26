'use client'
import Link from 'next/link'
import { useState } from 'react'
import { ShoppingCart, Store, ArrowDown, Lightbulb, Mail, Play } from 'lucide-react'

type Row = { label: string; value?: string; badge?: string }
type Step = {
  title: string
  you: string
  then: string
  screen: { heading: string; rows: Row[]; button?: string }
  tip?: string
}

const buyer: Step[] = [
  {
    title: 'Sign in',
    you: 'Create a free account with Google or email.',
    then: 'You are taken to the request form.',
    screen: { heading: 'Sign in', rows: [{ label: 'Continue with Google' }, { label: 'Or use your email' }], button: 'Sign in' },
  },
  {
    title: 'Post your request',
    you: 'Choose your car (make, model, year), type the part you need, pick your parish, and send.',
    then: 'Sellers on PartsFinda are notified about your request. You do not need to call anyone.',
    screen: {
      heading: 'New request',
      rows: [
        { label: 'Car', value: 'Honda Civic 2012' },
        { label: 'Part', value: 'Wing mirror' },
        { label: 'Parish', value: 'Kingston' },
        { label: 'Condition', value: 'Used is fine' },
      ],
      button: 'Send request',
    },
    tip: 'Always add model and year. "Wing mirror for Honda Civic 2012" gets better quotes than "Wing mirror".',
  },
  {
    title: 'Receive quotes',
    you: 'Open My Requests and wait. Quotes appear as sellers reply.',
    then: 'Each quote shows price, availability, delivery time and warranty. You also get a notification for every new quote.',
    screen: {
      heading: 'Quotes for: Wing mirror',
      rows: [
        { label: 'Seller A', value: 'J$7,500', badge: 'In stock' },
        { label: 'Seller B', value: 'J$6,800', badge: 'In stock' },
        { label: 'Seller C', value: 'J$9,200', badge: '2 days' },
      ],
    },
    tip: 'You do not have to decide quickly. Your request stays open for 30 days.',
  },
  {
    title: 'Accept one quote',
    you: 'Tap Accept on the quote you like best.',
    then: 'The other quotes close automatically, your request is marked fulfilled, and the seller is told.',
    screen: {
      heading: 'Seller B, J$6,800',
      rows: [{ label: 'Availability', value: 'In stock' }, { label: 'Delivery', value: 'Same day' }],
      button: 'Accept this quote',
    },
  },
  {
    title: 'Chat and finish the deal',
    you: 'Message the seller, agree on pickup or delivery, check the part, then pay.',
    then: 'Your phone and email were private until now. After accepting, you and the seller can share details.',
    screen: {
      heading: 'Chat with Seller B',
      rows: [{ label: 'You', value: 'I accepted your quote. Can I pick up today?' }, { label: 'Seller B', value: 'Yes, until 5 pm.' }],
    },
    tip: 'Check the part fits your car before paying. Meet in a public place.',
  },
]

const seller: Step[] = [
  {
    title: 'Create a seller account',
    you: 'Register as a seller, verify your email, and add your parish, brands and part categories.',
    then: 'Once verified, you start receiving buyer requests.',
    screen: { heading: 'Seller profile', rows: [{ label: 'Parish', value: 'St. Catherine' }, { label: 'Brands', value: 'Honda, Toyota' }, { label: 'Parts', value: 'Body parts, Mirrors' }], button: 'Save profile' },
  },
  {
    title: 'See new requests',
    you: 'Open your dashboard. New requests are listed with the car, part, condition, urgency and budget.',
    then: 'Buyer phone and email show as hidden until your quote is accepted.',
    screen: {
      heading: 'New requests',
      rows: [
        { label: 'Wing mirror, Honda Civic 2012', badge: 'High urgency' },
        { label: 'Brake pads, Toyota Axio 2014', badge: 'Medium' },
      ],
    },
  },
  {
    title: 'Send a quote, or skip',
    you: 'Enter price, availability, delivery time, warranty and notes. If you cannot supply it, tap Reject and it leaves your list.',
    then: 'The buyer is notified of your quote.',
    screen: {
      heading: 'Your quote',
      rows: [{ label: 'Price', value: 'J$6,800' }, { label: 'Availability', value: 'In stock' }, { label: 'Delivery', value: 'Same day' }],
      button: 'Send quote',
    },
    tip: 'You can quote each request only once. Check your price before sending.',
  },
  {
    title: 'Wait for the buyer',
    you: 'Nothing to do. You can look at other requests meanwhile.',
    then: 'You are notified if the buyer accepts. If they pick another seller, your quote is closed.',
    screen: { heading: 'My quotes', rows: [{ label: 'Wing mirror, Civic 2012', badge: 'Pending' }, { label: 'Brake pads, Axio 2014', badge: 'Accepted' }] },
  },
  {
    title: 'Chat and close the deal',
    you: 'Open the chat, confirm pickup or delivery, and hand over the part.',
    then: 'Now you can see the buyer\'s phone and email.',
    screen: { heading: 'Chat with buyer', rows: [{ label: 'Buyer', value: 'Can I pick up today?' }, { label: 'You', value: 'Yes, until 5 pm.' }] },
  },
]

function Screen({ s, color }: { s: Step['screen']; color: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden" aria-hidden="true">
      <div className={`${color} text-white text-sm font-semibold px-4 py-2`}>{s.heading}</div>
      <div className="p-4 space-y-2 text-sm">
        {s.rows.map(r => (
          <div key={r.label} className="flex items-center justify-between gap-3 border-b border-gray-100 pb-2 last:border-0">
            <span className="text-gray-500">{r.label}</span>
            <span className="flex items-center gap-2 font-medium text-gray-800 text-right">
              {r.value}
              {r.badge && <span className="bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded-full">{r.badge}</span>}
            </span>
          </div>
        ))}
        {s.button && <div className={`${color} text-white text-center rounded-lg py-2 font-semibold mt-2`}>{s.button}</div>}
      </div>
    </div>
  )
}

export default function HowItWorksPage() {
  const [role, setRole] = useState<'buyer' | 'seller'>('buyer')
  const isBuyer = role === 'buyer'
  const steps = isBuyer ? buyer : seller
  const solid = isBuyer ? 'bg-blue-700' : 'bg-green-700'

  return (
    <div className="min-h-screen bg-gray-50 text-gray-800">
      <header className="bg-blue-900 text-white py-14 px-4 text-center">
        <h1 className="text-4xl font-bold mb-3">How PartsFinda works</h1>
        <p className="text-blue-100 max-w-xl mx-auto">
          Buyers post the part they need. Sellers reply with a price. The buyer picks one and they chat to finish the deal.
        </p>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-10">
        {/* 🎬 Video tutorial */}
        <section className="mb-10">
          <div className="bg-black rounded-2xl overflow-hidden aspect-video shadow-lg">
            <video
              src="/videos/how-it-works.mp4"
              poster="/videos/how-it-works-poster.jpg"
              controls
              playsInline
              preload="metadata"
              className="w-full h-full"
            >
              Your browser does not support video playback.
            </video>
          </div>
          <p className="text-center text-sm text-gray-500 mt-3">
            Watch the 60-second overview, or follow the steps below.
          </p>
        </section>

        <p className="text-center font-semibold mb-3">Choose your role to see your steps</p>
        <div className="grid grid-cols-2 gap-3 mb-10" role="tablist">
          <button role="tab" aria-selected={isBuyer} onClick={() => setRole('buyer')}
            className={`rounded-xl p-4 border-2 text-left ${isBuyer ? 'border-blue-700 bg-blue-50' : 'border-gray-200 bg-white'}`}>
            <ShoppingCart className="w-6 h-6 text-blue-700 mb-1" />
            <div className="font-bold">I am a buyer</div>
            <div className="text-sm text-gray-600">I need a car part</div>
          </button>
          <button role="tab" aria-selected={!isBuyer} onClick={() => setRole('seller')}
            className={`rounded-xl p-4 border-2 text-left ${!isBuyer ? 'border-green-700 bg-green-50' : 'border-gray-200 bg-white'}`}>
            <Store className="w-6 h-6 text-green-700 mb-1" />
            <div className="font-bold">I am a seller</div>
            <div className="text-sm text-gray-600">I sell car parts</div>
          </button>
        </div>

        <ol className="space-y-2">
          {steps.map((s, i) => (
            <li key={s.title}>
              <div className="bg-white rounded-2xl border border-gray-200 p-5 md:p-6">
                <div className="flex items-center gap-3 mb-4">
                  <span className={`${solid} text-white w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg`}>{i + 1}</span>
                  <h2 className="text-xl font-bold">{s.title}</h2>
                </div>
                <div className="grid md:grid-cols-2 gap-5">
                  <div className="space-y-3">
                    <div>
                      <div className="text-sm font-semibold text-gray-500">You</div>
                      <p>{s.you}</p>
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-gray-500">Then</div>
                      <p>{s.then}</p>
                    </div>
                    {s.tip && (
                      <p className="flex gap-2 text-sm bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                        <Lightbulb className="w-4 h-4 text-yellow-600 shrink-0 mt-0.5" />{s.tip}
                      </p>
                    )}
                  </div>
                  <Screen s={s.screen} color={solid} />
                </div>
              </div>
              {i < steps.length - 1 && <ArrowDown className="w-6 h-6 text-gray-400 mx-auto my-2" aria-hidden="true" />}
            </li>
          ))}
        </ol>

        <div className="mt-12 text-center">
          <h2 className="text-2xl font-bold mb-4">{isBuyer ? 'Ready to find your part?' : 'Ready to receive requests?'}</h2>
          <Link href={isBuyer ? '/request-part' : '/auth/register?role=seller'} className={`${solid} text-white px-8 py-3 rounded-lg font-bold inline-block`}>
            {isBuyer ? 'Request a part' : 'Create seller account'}
          </Link>
          <p className="mt-6 text-sm text-gray-600 flex items-center justify-center gap-2">
            <Mail className="w-4 h-4" /> Stuck? Write to info@partsfinda.com
          </p>
        </div>
      </main>
    </div>
  )
}