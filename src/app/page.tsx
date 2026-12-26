'use client'
import Link from 'next/link'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Search, MessageSquare, Check, Lock, Bell, Store, ShoppingCart, FileText, ArrowRight, Mail, Phone, MapPin } from 'lucide-react'
import { vehicleMakes, getModelsForMake, getYearRange } from '@/lib/vehicleData'
import OnboardingModal from '@/components/OnboardingModal';

const inputCls = 'w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white'

export default function HomePage() {
  const router = useRouter()
  const [v, setV] = useState({ make: '', model: '', year: '', partName: '' })
  const [models, setModels] = useState<string[]>([])

  useEffect(() => {
    setModels(v.make ? getModelsForMake(v.make) : [])
  }, [v.make])

  const goRequest = () => {
    const p = new URLSearchParams()
    if (v.make) p.append('make', v.make)
    if (v.model) p.append('model', v.model)
    if (v.year) p.append('year', v.year)
    if (v.partName) p.append('search', v.partName)
    router.push(`/request-part?${p.toString()}`)
  }

  const popularParts = [
    { name: 'Brake Pads', price: 'J$8,500', image: '/images/brake-pad.jpg' },
    { name: 'Oil Filter', price: 'J$2,200', image: '/images/oil-filter.jpg' },
    { name: 'Spark Plugs', price: 'J$1,800', image: '/images/spark-plugs.jpg' },
    { name: 'Air Filter', price: 'J$3,500', image: '/images/air-filter.jpg' },
    { name: 'Battery', price: 'J$12,500', image: '/images/batteries.jpg' },
    { name: 'Radiator', price: 'J$15,800', image: '/images/radiators.jpg' },
    { name: 'Alternator', price: 'J$18,500', image: '/images/alternators.jpg' },
    { name: 'Transmission Fluid', price: 'J$4,200', image: '/images/transmission-fluid.jpg' },
  ]

  const faqs = [
    ['Does it cost anything to post a request?', 'No. Posting a request and receiving quotes is free for buyers.'],
    ['Who can see my phone number and email?', 'Nobody until you accept a quote. Sellers only see your name and what you need. Once you accept, you and that seller can chat and share details.'],
    ['Am I forced to buy from the first seller?', 'No. Wait for as many quotes as you like, compare, and accept only the one you want. A request stays open for 30 days.'],
    ['What happens to the other sellers when I accept?', 'Their quotes are closed automatically and the request is marked fulfilled.'],
    ['I own a parts shop. How do I start?', 'Create a seller account. New requests from buyers appear in your dashboard and you reply with a price.'],
  ]

  return (
    <div className="min-h-screen bg-white text-gray-800">
        <div className="min-h-screen bg-white text-gray-800">
    <OnboardingModal />   {/* ← ye add karo */}
    

      {/* HERO: what the site is, in one sentence + two clear doors */}
      <section className="bg-blue-900 text-white">
        <div className="max-w-7xl mx-auto px-4 py-16 grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <h1 className="text-4xl lg:text-5xl font-bold leading-tight mb-5">
              Tell us the part you need.<br />
              <span className="text-yellow-400">Jamaican sellers send you their price.</span>
            </h1>
            
<p className="text-lg text-blue-100 mb-8 max-w-xl">
  PartsFinda is an online marketplace where drivers in Jamaica request car parts and get
  quotes from sellers. You can sign in with Google to manage your requests.
  PartsFinda does not offer AI image generation.
</p>
            <div className="grid sm:grid-cols-2 gap-4 max-w-xl">
              <Link href="#request" className="bg-yellow-400 hover:bg-yellow-300 text-black rounded-xl p-5 transition-colors">
                <ShoppingCart className="w-6 h-6 mb-2" />
                <div className="font-bold text-lg">I need a part</div>
                <div className="text-sm text-black/70">Post a request, get quotes</div>
              </Link>
              <Link href="/auth/seller-register" className="bg-white/10 hover:bg-white/20 border border-white/30 rounded-xl p-5 transition-colors">
                <Store className="w-6 h-6 mb-2" />
                <div className="font-bold text-lg">I sell parts</div>
                <div className="text-sm text-blue-100">Receive requests, send quotes</div>
              </Link>
            </div>
            <p className="text-sm text-blue-200 mt-5">
              New here? <Link href="/how-it-works" className="underline font-semibold">See how it works in 2 minutes</Link>
            </p>
          </div>

          {/* Mini product demo: request -> quotes -> chat */}
          <div className="bg-white text-gray-800 rounded-2xl shadow-2xl p-5 space-y-4">
            <div className="flex items-start gap-3">
              <div className="bg-blue-100 text-blue-700 rounded-lg p-2"><FileText className="w-5 h-5" /></div>
              <div>
                <div className="text-xs text-gray-500">Buyer's request</div>
                <div className="font-bold">Wing mirror, Honda Civic 2012</div>
                <div className="text-sm text-gray-500">Kingston, used is fine</div>
              </div>
            </div>
            <div className="text-xs font-semibold text-gray-500">3 quotes received</div>
            {[['Kingston Auto Parts', 'J$7,500', 'In stock'], ['Spanish Town Motors', 'J$6,800', 'In stock'], ['Montego Bay Auto', 'J$9,200', '2 days']].map(([n, p, a], i) => (
              <div key={n} className={`flex items-center justify-between rounded-lg border p-3 ${i === 1 ? 'border-green-500 bg-green-50' : 'border-gray-200'}`}>
                <div>
                  <div className="font-semibold text-sm">{n}</div>
                  <div className="text-xs text-gray-500">{a}</div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="font-bold">{p}</div>
                  {i === 1 && <span className="bg-green-600 text-white text-xs px-2 py-1 rounded-full flex items-center gap-1"><Check className="w-3 h-3" />Accepted</span>}
                </div>
              </div>
            ))}
            <div className="flex items-center gap-2 text-sm text-green-700 bg-green-50 rounded-lg p-3">
              <MessageSquare className="w-4 h-4" /> Chat opens with the seller you accept
            </div>
          </div>
        </div>
      </section>

      {/* BUYER vs SELLER */}
      <section className="py-16">
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-2">Two sides, one marketplace</h2>
          <p className="text-center text-gray-600 mb-10">Everyone on PartsFinda is either a buyer or a seller.</p>
          <div className="grid md:grid-cols-2 gap-8">
            <div className="rounded-2xl border-2 border-blue-200 p-8">
              <div className="flex items-center gap-3 mb-4"><ShoppingCart className="w-7 h-7 text-blue-700" /><h3 className="text-2xl font-bold text-blue-900">Buyer</h3></div>
              <p className="mb-4 text-gray-600">You need a part for your car. You do not have to call around.</p>
              <ul className="space-y-2 mb-6">
                {['Post a request with your car and the part', 'Sellers are notified and send you prices', 'Compare quotes and accept the best one', 'Chat with that seller and arrange pickup or delivery'].map(t => (
                  <li key={t} className="flex gap-2"><Check className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />{t}</li>
                ))}
              </ul>
              <Link href="#request" className="inline-flex items-center gap-2 bg-blue-700 hover:bg-blue-800 text-white px-6 py-3 rounded-lg font-semibold">Request a part <ArrowRight className="w-4 h-4" /></Link>
            </div>
            <div className="rounded-2xl border-2 border-green-200 p-8">
              <div className="flex items-center gap-3 mb-4"><Store className="w-7 h-7 text-green-700" /><h3 className="text-2xl font-bold text-green-900">Seller</h3></div>
              <p className="mb-4 text-gray-600">You sell car parts. Buyers come to you with exactly what they want.</p>
              <ul className="space-y-2 mb-6">
                {['Get notified when a buyer posts a request', 'Reply with your price, stock and delivery time', 'Skip requests you cannot fill', 'If you are accepted, chat and close the deal'].map(t => (
                  <li key={t} className="flex gap-2"><Check className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />{t}</li>
                ))}
              </ul>
              <Link href="/auth/seller-register" className="inline-flex items-center gap-2 bg-green-700 hover:bg-green-800 text-white px-6 py-3 rounded-lg font-semibold">Become a seller <ArrowRight className="w-4 h-4" /></Link>
            </div>
          </div>
        </div>
      </section>

      {/* STEPS */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-10">How a deal happens</h2>
          <div className="grid md:grid-cols-4 gap-6">
            {[
              [FileText, 'Buyer posts a request', 'Car make, model, year and the part needed.'],
              [Bell, 'Sellers get notified', 'Every verified seller is alerted about the new request.'],
              [Search, 'Sellers send quotes', 'Price, availability and delivery time, side by side.'],
              [MessageSquare, 'Accept and chat', 'Accept one quote. A private chat opens with that seller.'],
            ].map(([Icon, title, text]: any, i) => (
              <div key={title} className="bg-white rounded-xl p-6 border border-gray-200">
                <div className="flex items-center gap-3 mb-3">
                  <span className="bg-blue-900 text-white w-8 h-8 rounded-full flex items-center justify-center font-bold">{i + 1}</span>
                  <Icon className="w-5 h-5 text-blue-700" />
                </div>
                <h3 className="font-bold mb-1">{title}</h3>
                <p className="text-sm text-gray-600">{text}</p>
              </div>
            ))}
          </div>
          <div className="text-center mt-8">
            <Link href="/how-it-works" className="text-blue-700 font-semibold underline">Read the full guide for buyers and sellers</Link>
          </div>
        </div>
      </section>

      {/* QUICK REQUEST */}
      <section id="request" className="py-16">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-2">Start your request</h2>
          <p className="text-center text-gray-600 mb-8">Fill in what you know. You will add the rest on the next page.</p>
          <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-6 md:p-8 space-y-4">
            <div className="grid md:grid-cols-3 gap-4">
              <select className={inputCls} value={v.make} onChange={e => setV({ ...v, make: e.target.value, model: '' })}>
                <option value="">Make</option>
                {vehicleMakes.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
              <select className={inputCls} value={v.model} disabled={!v.make} onChange={e => setV({ ...v, model: e.target.value })}>
                <option value="">Model</option>
                {models.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
              <select className={inputCls} value={v.year} onChange={e => setV({ ...v, year: e.target.value })}>
                <option value="">Year</option>
                {getYearRange().map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
            <input className={inputCls} placeholder="Part you need, e.g. wing mirror" value={v.partName} onChange={e => setV({ ...v, partName: e.target.value })} />
            <button onClick={goRequest} className="w-full bg-blue-700 hover:bg-blue-800 text-white py-3 rounded-lg font-bold text-lg">Continue to request</button>
            <p className="flex items-center justify-center gap-2 text-sm text-gray-500"><Lock className="w-4 h-4" /> Your phone and email stay private until you accept a quote.</p>
          </div>
        </div>
      </section>

      {/* PARTS */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-2">Parts people ask for most</h2>
          <p className="text-center text-gray-600 mb-10">Typical prices in Jamaica. Real quotes come from sellers.</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            {popularParts.map(p => (
              <button key={p.name} onClick={() => router.push(`/request-part?search=${encodeURIComponent(p.name)}`)} className="bg-white border border-gray-200 rounded-lg p-4 text-left hover:shadow-lg transition-shadow">
                <div className="h-36 flex items-center justify-center bg-gray-50 rounded-md mb-3 p-2">
                  <img src={p.image} alt={p.name} className="max-h-full max-w-full object-contain" />
                </div>
                <div className="font-bold">{p.name}</div>
                <div className="text-green-600 font-bold">from {p.price}</div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-center mb-8">Common questions</h2>
          <div className="space-y-3">
            {faqs.map(([q, a]) => (
              <details key={q} className="border border-gray-200 rounded-lg p-4 group">
                <summary className="font-semibold cursor-pointer">{q}</summary>
                <p className="text-gray-600 mt-2">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CONTACT */}
      <section className="py-12 bg-blue-900 text-white">
        <div className="max-w-5xl mx-auto px-4 grid md:grid-cols-3 gap-6 text-center">
          <div><Mail className="w-6 h-6 mx-auto mb-2" />info@partsfinda.com</div>
          <div><Phone className="w-6 h-6 mx-auto mb-2" />1-876-393-9151</div>
          <div><MapPin className="w-6 h-6 mx-auto mb-2" />Kingston, Jamaica</div>
        </div>
      </section>
    </div>
      </div>
  )
}