'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Check, Upload, Building, MapPin, User, FileText, CreditCard, Star, Shield,
  CheckCircle, AlertCircle, ArrowRight, ArrowLeft, Briefcase, Crown, Award,
  Users, TrendingUp, Sparkles, Loader2
} from 'lucide-react';
import { useToast } from '@/hooks/useToast';

const jamaicaParishes = ['Kingston', 'St. Andrew', 'St. Thomas', 'Portland', 'St. Mary', 'St. Ann', 'Trelawny', 'St. James', 'Hanover', 'Westmoreland', 'St. Elizabeth', 'Manchester', 'Clarendon', 'St. Catherine'];
const businessTypes = [
  { value: 'auto_parts_shop', label: 'Auto Parts Shop' }, { value: 'mechanic_shop', label: 'Mechanic Shop' },
  { value: 'dealer', label: 'Vehicle Dealer' }, { value: 'distributor', label: 'Parts Distributor' },
  { value: 'manufacturer', label: 'Parts Manufacturer' }, { value: 'individual', label: 'Individual Seller' },
];
const specializationOptions = ['Engine Parts', 'Brake Systems', 'Suspension', 'Electrical', 'Transmission', 'Body Parts', 'Filters', 'Oil & Fluids', 'Tires & Wheels', 'Exhaust System', 'Cooling System', 'Interior Parts'];
const vehicleBrandOptions = ['Toyota', 'Honda', 'Nissan', 'Mitsubishi', 'BMW', 'Mercedes-Benz', 'Audi', 'Volkswagen', 'Ford', 'Chevrolet', 'Hyundai', 'Kia', 'Mazda', 'Subaru', 'Suzuki', 'Isuzu'];

const membershipPlans = [
  { id: 'basic', name: 'Basic', price: 'J$0', recommended: false, icon: <Briefcase className="w-5 h-5" />, features: ['Basic listing', '24-hour response delay', 'Email notifications', 'Basic analytics'] },
  { id: 'premium', name: 'Premium', price: 'J$2,500', recommended: true, icon: <Crown className="w-5 h-5" />, features: ['Priority listing', 'Instant notifications', 'Advanced analytics', 'Customer support'] },
  { id: 'enterprise', name: 'Enterprise', price: 'J$5,000', recommended: false, icon: <Award className="w-5 h-5" />, features: ['Top placement', 'Featured supplier badge', 'Bulk messaging', 'Dedicated account manager'] },
];

const steps = [
  { number: 1, title: 'Personal Info', hint: 'About you, the owner', icon: <User className="w-4 h-4" /> },
  { number: 2, title: 'Business Details', hint: 'About your business', icon: <Building className="w-4 h-4" /> },
  { number: 3, title: 'Location & Contact', hint: 'Where customers can find you', icon: <MapPin className="w-4 h-4" /> },
  { number: 4, title: 'Specializations', hint: 'What you sell', icon: <Star className="w-4 h-4" /> },
  { number: 5, title: 'Documents', hint: 'Optional but recommended', icon: <FileText className="w-4 h-4" /> },
  { number: 6, title: 'Membership', hint: 'Pick a plan and finish', icon: <CreditCard className="w-4 h-4" /> },
];

const inputCls = 'w-full px-3 py-2.5 border border-gray-300 rounded-lg bg-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent';

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs font-medium text-gray-700 mb-1">{label}{required && <span className="text-red-500"> *</span>}</span>
      {children}
    </label>
  );
}

function Chips({ options, selected, onToggle }: { options: string[]; selected: string[]; onToggle: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(o => {
        const on = selected.includes(o);
        return (
          <button type="button" key={o} onClick={() => onToggle(o)} aria-pressed={on}
            className={`px-3 py-1.5 rounded-full border text-sm ${on ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-gray-300 text-gray-700 hover:border-blue-400'}`}>
            {on && <Check className="w-3 h-3 inline mr-1" />}{o}
          </button>
        );
      })}
    </div>
  );
}

function FileBox({ title, file, onPick }: { title: string; file: File | null; onPick: (f: File | null) => void }) {
  return (
    <label className={`block border-2 border-dashed rounded-lg p-3 text-center cursor-pointer ${file ? 'border-green-400 bg-green-50' : 'border-gray-300 hover:border-blue-400'}`}>
      <div className="text-sm font-medium mb-1">{title}</div>
      {file ? <CheckCircle className="w-6 h-6 text-green-500 mx-auto" /> : <Upload className="w-6 h-6 text-gray-400 mx-auto" />}
      <div className="text-xs text-gray-600 mt-1 truncate">{file ? file.name : 'Click to upload'}</div>
      <div className="text-[11px] text-gray-400">PDF, JPG, PNG up to 5MB</div>
      {file && <button type="button" onClick={e => { e.preventDefault(); onPick(null); }} className="text-xs text-red-600 font-medium mt-1">Remove</button>}
      <input type="file" accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={e => { onPick(e.target.files?.[0] || null); e.target.value = ''; }} />
    </label>
  );
}

function PlanCard({ plan, selected, onClick, cta }: { plan: typeof membershipPlans[number]; selected?: boolean; onClick: () => void; cta?: string }) {
  return (
    <div onClick={onClick} className={`relative rounded-xl border-2 p-4 cursor-pointer bg-white ${selected ? 'border-blue-500 bg-blue-50' : plan.recommended ? 'border-blue-300' : 'border-gray-200 hover:border-gray-300'}`}>
      {plan.recommended && (
        <span className="absolute -top-2.5 right-3 bg-green-600 text-white px-2 py-0.5 rounded-full text-[11px] font-semibold flex items-center gap-1"><Sparkles className="w-3 h-3" />Most Popular</span>
      )}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2 font-bold text-gray-800">{plan.icon}{plan.name}</div>
        <div className="font-bold text-blue-600">{plan.price}<span className="text-xs text-gray-500 font-normal">/month</span></div>
      </div>
      <ul className="grid grid-cols-2 gap-x-2 gap-y-1">
        {plan.features.map(f => <li key={f} className="flex items-start gap-1 text-xs text-gray-600"><Check className="w-3 h-3 text-green-500 mt-0.5 shrink-0" />{f}</li>)}
      </ul>
      {cta && <button type="button" className={`mt-3 w-full py-2 rounded-lg text-sm font-semibold ${plan.recommended ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-gray-200 text-gray-800 hover:bg-gray-300'}`}>{cta}</button>}
    </div>
  );
}

type ListKey = 'specializations' | 'vehicleBrands';
type FileKey = 'businessLicense' | 'taxCertificate' | 'insuranceCertificate';

export default function SellerSignupPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const { infomsg } = useToast();

  const [sellerForm, setSellerForm] = useState({
    ownerName: '', email: '', phone: '', password: '', confirmPassword: '',
    businessName: '', businessType: 'auto_parts_shop', businessRegistrationNumber: '', taxId: '', yearsInBusiness: '',
    address: '', parish: '', city: '', postalCode: '', businessPhone: '', businessEmail: '', website: '',
    specializations: [] as string[], vehicleBrands: [] as string[], partCategories: [] as string[],
    businessLicense: null as File | null, taxCertificate: null as File | null, insuranceCertificate: null as File | null,
    membershipPlan: 'basic', agreeToTerms: false, agreeToVerification: false,
  });

  const f = sellerForm;
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const v = type === 'checkbox' ? (e.target as HTMLInputElement).checked : value;
    setSellerForm(p => ({ ...p, [name]: v }));
  };
  const toggleIn = (field: ListKey) => (value: string) =>
    setSellerForm(p => ({ ...p, [field]: p[field].includes(value) ? p[field].filter(i => i !== value) : [...p[field], value] }));

  const handleFileChange = (field: FileKey) => (file: File | null) => {
    if (file) {
      if (file.size > 5 * 1024 * 1024) return infomsg('File size must be less than 5MB. Please choose a smaller file.');
      if (!['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'].includes(file.type)) return infomsg('Only PDF, JPG, and PNG files are allowed.');
    }
    setSellerForm(p => ({ ...p, [field]: file }));
  };

  // Same rules as before; now returns what is missing so the person knows what to fix
  const missing = (step: number): string => {
    switch (step) {
      case 1:
        if (!(f.ownerName && f.email && f.phone && f.password && f.confirmPassword)) return 'Enter your name, email, phone and both password fields.';
        if (f.password !== f.confirmPassword) return 'Passwords do not match.';
        return '';
      case 2: return f.businessName && f.businessType && f.yearsInBusiness ? '' : 'Enter your business name, type and years in business.';
      case 3: return f.address && f.parish && f.city && f.businessPhone ? '' : 'Enter your address, parish, city and business phone.';
      case 4: return f.specializations.length > 0 ? '' : 'Choose at least one part category.';
      case 5: return '';
      case 6: return f.membershipPlan && f.agreeToTerms && f.agreeToVerification ? '' : 'Tick both boxes to agree and submit.';
      default: return 'Something is missing.';
    }
  };

  const nextStep = () => { const m = missing(currentStep); setError(m); if (!m) setCurrentStep(p => Math.min(p + 1, 6)); };
  const prevStep = () => { setCurrentStep(p => Math.max(p - 1, 1)); setError(''); };

  const handleSubmit = async () => {
    const m = missing(6);
    if (m) { setError(m); return; }
    setLoading(true); setError('');
    try {
      const uploadFile = async (file: File | null, type: string): Promise<string | null> => {
        if (!file) return null;
        const fd = new FormData();
        fd.append('file', file); fd.append('type', type); fd.append('sellerEmail', f.email);
        const res = await fetch('/api/upload', { method: 'POST', body: fd });
        const result = await res.json();
        if (!res.ok) throw new Error(result.error || `Failed to upload ${type}`);
        return result.fileUrl;
      };
      const [businessLicenseUrl, taxCertificateUrl, insuranceCertificateUrl] = await Promise.all([
        uploadFile(f.businessLicense, 'business_license'),
        uploadFile(f.taxCertificate, 'tax_certificate'),
        uploadFile(f.insuranceCertificate, 'insurance_certificate'),
      ]);

      const submissionData = {
        ownerName: f.ownerName, email: f.email, phone: f.phone, password: f.password,
        businessName: f.businessName, businessType: f.businessType,
        businessRegistrationNumber: f.businessRegistrationNumber || undefined, taxId: f.taxId || undefined,
        yearsInBusiness: f.yearsInBusiness, address: f.address, parish: f.parish, city: f.city,
        postalCode: f.postalCode || undefined, businessPhone: f.businessPhone,
        businessEmail: f.businessEmail || undefined, website: f.website || undefined,
        specializations: f.specializations, vehicleBrands: f.vehicleBrands, partCategories: f.partCategories || [],
        businessLicense: businessLicenseUrl, taxCertificate: taxCertificateUrl, insuranceCertificate: insuranceCertificateUrl,
        membershipPlan: f.membershipPlan, agreeToTerms: f.agreeToTerms, agreeToVerification: f.agreeToVerification,
      };

      const res = await fetch('/api/auth/seller-register', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(submissionData),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || 'Failed to submit application');
      if (!result.success) throw new Error(result.error || 'Application submission failed');
      router.push(`/auth/seller-application-submitted?applicationId=${result.data.applicationId}&businessName=${encodeURIComponent(result.data.businessName)}&email=${encodeURIComponent(result.data.email)}&membershipPlan=${encodeURIComponent(result.data.membershipPlan)}`);
    } catch (err: any) {
      console.error('Application submission error:', err);
      setError(err.message || 'Failed to submit application. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const openForm = (plan?: string) => {
    if (plan) setSellerForm(p => ({ ...p, membershipPlan: plan }));
    setShowForm(true);
    window.scrollTo({ top: 0 });
  };

  const stepContent = () => {
    switch (currentStep) {
      case 1: return (
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2"><Field label="Full Name" required><input className={inputCls} name="ownerName" value={f.ownerName} onChange={handleChange} placeholder="John Doe" /></Field></div>
          <Field label="Email Address" required><input className={inputCls} type="email" name="email" value={f.email} onChange={handleChange} placeholder="john@example.com" /></Field>
          <Field label="Phone Number" required><input className={inputCls} type="tel" name="phone" value={f.phone} onChange={handleChange} placeholder="+876 XXX XXXX" /></Field>
          <Field label="Password" required><input className={inputCls} type="password" name="password" value={f.password} onChange={handleChange} placeholder="Minimum 8 characters" /></Field>
          <Field label="Confirm Password" required>
            <input className={inputCls} type="password" name="confirmPassword" value={f.confirmPassword} onChange={handleChange} placeholder="Repeat your password" />
            {f.password && f.confirmPassword && f.password !== f.confirmPassword && <span className="text-red-600 text-xs mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" />Passwords do not match</span>}
          </Field>
        </div>
      );
      case 2: return (
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2"><Field label="Business Name" required><input className={inputCls} name="businessName" value={f.businessName} onChange={handleChange} placeholder="Kingston Auto Parts Ltd." /></Field></div>
          <Field label="Business Type" required>
            <select className={inputCls} name="businessType" value={f.businessType} onChange={handleChange}>
              {businessTypes.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </Field>
          <Field label="Years in Business" required>
            <select className={inputCls} name="yearsInBusiness" value={f.yearsInBusiness} onChange={handleChange}>
              <option value="">Select years</option><option value="0-1">Less than 1 year</option><option value="1-3">1-3 years</option>
              <option value="3-5">3-5 years</option><option value="5-10">5-10 years</option><option value="10+">More than 10 years</option>
            </select>
          </Field>
          <Field label="Business Registration Number"><input className={inputCls} name="businessRegistrationNumber" value={f.businessRegistrationNumber} onChange={handleChange} placeholder="Company registration number" /></Field>
          <Field label="Tax ID / TRN"><input className={inputCls} name="taxId" value={f.taxId} onChange={handleChange} placeholder="Tax Registration Number" /></Field>
        </div>
      );
      case 3: return (
        <div className="grid sm:grid-cols-3 gap-3">
          <div className="sm:col-span-3"><Field label="Business Address" required><input className={inputCls} name="address" value={f.address} onChange={handleChange} placeholder="123 Main Street" /></Field></div>
          <Field label="Parish" required>
            <select className={inputCls} name="parish" value={f.parish} onChange={handleChange}>
              <option value="">Select Parish</option>{jamaicaParishes.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </Field>
          <Field label="City/Town" required><input className={inputCls} name="city" value={f.city} onChange={handleChange} placeholder="Kingston" /></Field>
          <Field label="Postal Code"><input className={inputCls} name="postalCode" value={f.postalCode} onChange={handleChange} placeholder="Kingston 10" /></Field>
          <Field label="Business Phone" required><input className={inputCls} type="tel" name="businessPhone" value={f.businessPhone} onChange={handleChange} placeholder="+876 XXX XXXX" /></Field>
          <Field label="Business Email"><input className={inputCls} type="email" name="businessEmail" value={f.businessEmail} onChange={handleChange} placeholder="info@business.com" /></Field>
          <Field label="Website"><input className={inputCls} type="url" name="website" value={f.website} onChange={handleChange} placeholder="https://www.business.com" /></Field>
        </div>
      );
      case 4: return (
        <div className="space-y-4">
          <div>
            <div className="text-sm font-semibold mb-1">Part Categories <span className="text-red-500">*</span> <span className="font-normal text-gray-500">Select all that apply</span></div>
            <Chips options={specializationOptions} selected={f.specializations} onToggle={toggleIn('specializations')} />
          </div>
          <div>
            <div className="text-sm font-semibold mb-1">Vehicle Brands <span className="font-normal text-gray-500">Which brands do you have parts for?</span></div>
            <Chips options={vehicleBrandOptions} selected={f.vehicleBrands} onToggle={toggleIn('vehicleBrands')} />
          </div>
        </div>
      );
      case 5: return (
        <div className="space-y-3">
          <p className="text-xs bg-blue-50 border border-blue-200 rounded-lg p-2 text-gray-700 flex gap-2"><Shield className="w-4 h-4 text-blue-600 shrink-0" />Verified sellers get a verified badge, higher ranking, access to premium features and faster approval.</p>
          <div className="grid sm:grid-cols-3 gap-3">
            <FileBox title="Business License" file={f.businessLicense} onPick={handleFileChange('businessLicense')} />
            <FileBox title="Tax Certificate" file={f.taxCertificate} onPick={handleFileChange('taxCertificate')} />
            <FileBox title="Insurance Certificate" file={f.insuranceCertificate} onPick={handleFileChange('insuranceCertificate')} />
          </div>
        </div>
      );
      case 6: return (
        <div className="space-y-3">
          <div className="grid md:grid-cols-3 gap-3 pt-2">
            {membershipPlans.map(p => (
              <div key={p.id} className="[&_ul]:grid-cols-1">
                <PlanCard plan={p} selected={f.membershipPlan === p.id} onClick={() => setSellerForm(s => ({ ...s, membershipPlan: p.id }))} />
              </div>
            ))}
          </div>
          <div className="space-y-2 bg-gray-50 border border-gray-200 rounded-lg p-3">
            <label className="flex items-start gap-2 text-sm text-gray-700">
              <input type="checkbox" name="agreeToTerms" checked={f.agreeToTerms} onChange={handleChange} className="mt-0.5 h-4 w-4" />
              <span>I agree to the <Link href="/terms" className="text-blue-600 underline">Terms of Service</Link> and <Link href="/privacy" className="text-blue-600 underline">Privacy Policy</Link></span>
            </label>
            <label className="flex items-start gap-2 text-sm text-gray-700">
              <input type="checkbox" name="agreeToVerification" checked={f.agreeToVerification} onChange={handleChange} className="mt-0.5 h-4 w-4" />
              <span>I consent to business verification checks and understand my application will be reviewed before approval</span>
            </label>
          </div>
        </div>
      );
    }
  };

  /* ---------------- FORM VIEW ---------------- */
  if (showForm) {
    const cur = steps[currentStep - 1];
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-3xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between mb-4">
            <button onClick={() => setShowForm(false)} className="text-sm text-gray-600 hover:text-blue-600 flex items-center gap-1"><ArrowLeft className="w-4 h-4" />Back to Information</button>
            <Link href="/" className="bg-blue-600 text-white px-3 py-1 rounded-lg font-bold">PartsFinda</Link>
          </div>

          {/* Progress */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-3 mb-4">
            <div className="flex items-center">
              {steps.map((s, i) => (
                <div key={s.number} className="flex items-center flex-1 last:flex-none">
                  <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center shrink-0 ${currentStep >= s.number ? 'bg-blue-600 border-blue-600 text-white' : 'border-gray-300 text-gray-400'} ${currentStep === s.number ? 'ring-4 ring-blue-100' : ''}`}>
                    {currentStep > s.number ? <Check className="w-4 h-4" /> : s.icon}
                  </div>
                  {i < steps.length - 1 && <div className={`h-0.5 flex-1 mx-1 ${currentStep > s.number ? 'bg-blue-600' : 'bg-gray-300'}`} />}
                </div>
              ))}
            </div>
            <div className="mt-2 text-sm"><span className="font-semibold text-gray-800">Step {currentStep} of 6: {cur.title}</span><span className="text-gray-500"> · {cur.hint}</span></div>
          </div>

          {/* Content */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 md:p-5">
            {stepContent()}

            {error && <div role="alert" className="mt-3 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-sm text-red-700"><AlertCircle className="w-4 h-4 shrink-0" />{error}</div>}

            <div className="flex justify-between items-center mt-4 pt-3 border-t border-gray-200">
              {currentStep > 1 ? (
                <button onClick={prevStep} className="px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium hover:bg-gray-50 flex items-center gap-1"><ArrowLeft className="w-4 h-4" />Previous</button>
              ) : <span />}
              {currentStep < 6 ? (
                <button onClick={nextStep} className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold flex items-center gap-1">Next Step<ArrowRight className="w-4 h-4" /></button>
              ) : (
                <button onClick={handleSubmit} disabled={loading} className="px-5 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-semibold flex items-center gap-2 disabled:opacity-50">
                  {loading ? <><Loader2 className="w-4 h-4 animate-spin" />Submitting...</> : <><CheckCircle className="w-4 h-4" />Submit Application</>}
                </button>
              )}
            </div>
          </div>

          <p className="mt-4 text-center text-sm text-gray-600">Already have an account? <Link href="/auth/login" className="text-blue-600 font-medium hover:underline">Sign in here</Link></p>
        </div>
      </div>
    );
  }

  /* ---------------- INFORMATION VIEW ---------------- */
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero + how it works, one screen */}
      <section className="bg-gradient-to-r from-blue-600 via-blue-700 to-purple-700 text-white py-8 px-4">
        <div className="max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-white/20 px-3 py-1 rounded-full text-xs font-medium mb-3"><Sparkles className="w-3 h-3" />Join 500+ Verified Suppliers</div>
          <h1 className="text-3xl md:text-4xl font-bold mb-2">Grow Your Auto Parts <span className="text-yellow-300">Business in Jamaica</span></h1>
          <p className="text-blue-100 max-w-2xl mx-auto mb-4">Connect with thousands of buyers across Jamaica. Get verified, list your parts, and start selling today.</p>
          <div className="grid sm:grid-cols-3 gap-2 max-w-3xl mx-auto mb-5 text-left text-sm">
            {['Buyers post the part they need', 'You send your price', 'Buyer accepts, you chat and sell'].map((t, i) => (
              <div key={t} className="bg-white/10 rounded-lg px-3 py-2 flex items-center gap-2"><span className="bg-yellow-400 text-black w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs shrink-0">{i + 1}</span>{t}</div>
            ))}
          </div>
          <button onClick={() => openForm()} className="bg-white text-blue-700 px-6 py-3 rounded-xl font-bold hover:shadow-xl inline-flex items-center gap-2"><User className="w-4 h-4" />Become a Verified Supplier<ArrowRight className="w-4 h-4" /></button>
        </div>
      </section>

      {/* Benefits */}
      <section className="max-w-5xl mx-auto px-4 pt-6">
        <h2 className="text-xl font-bold text-gray-800 mb-3">Why Become a Supplier?</h2>
        <div className="grid md:grid-cols-3 gap-3">
          {[
            [<Users key="u" className="w-5 h-5 text-blue-600" />, 'bg-blue-100', 'Reach More Customers', 'Connect with auto parts buyers across Jamaica actively looking for parts.'],
            [<TrendingUp key="t" className="w-5 h-5 text-green-600" />, 'bg-green-100', 'Grow Your Business', 'Increase sales with targeted marketing and analytics tools to track performance.'],
            [<Shield key="s" className="w-5 h-5 text-purple-600" />, 'bg-purple-100', 'Build Trust', 'Get verified and earn a trusted badge to stand out and build credibility.'],
          ].map(([icon, bg, title, text]: any) => (
            <div key={title} className="bg-white rounded-xl border border-gray-200 p-4 flex gap-3">
              <div className={`${bg} w-10 h-10 rounded-lg flex items-center justify-center shrink-0`}>{icon}</div>
              <div><h3 className="font-bold text-gray-800">{title}</h3><p className="text-sm text-gray-600">{text}</p></div>
            </div>
          ))}
        </div>
      </section>

      {/* Plans */}
      <section className="max-w-5xl mx-auto px-4 py-6">
        <h2 className="text-xl font-bold text-gray-800 mb-1">Choose Your Membership Plan</h2>
        <p className="text-sm text-gray-600 mb-4">Pick a plan now. You can change it later.</p>
        <div className="grid md:grid-cols-3 gap-4">
          {membershipPlans.map(p => <PlanCard key={p.id} plan={p} cta="Get Started" onClick={() => openForm(p.id)} />)}
        </div>
      </section>
    </div>
  );
}