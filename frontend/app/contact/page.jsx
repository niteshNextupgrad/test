import { Mail, Phone, MapPin, Clock, Send } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';

const info = [
  { icon: MapPin, title: 'Visit us', lines: ['123 Commerce St.', 'New York, NY 10001'] },
  { icon: Phone, title: 'Call us', lines: ['+1 (555) 123-4567'] },
  { icon: Mail, title: 'Email us', lines: ['support@mystore.com'] },
  { icon: Clock, title: 'Opening hours', lines: ['Mon to Fri: 9am to 6pm', 'Sat: 10am to 4pm'] },
];

export default function ContactPage() {
  return (
    <>
      <PageHeader
        title="Contact us"
        subtitle="Have a question or need help with an order? We'd love to hear from you."
        crumbs={[{ label: 'Contact' }]}
      />

      <div className="container-x py-16">
        <div className="grid gap-8 lg:grid-cols-5">
          {/* Info */}
          <div className="relative overflow-hidden rounded-3xl bg-brand-900 p-8 text-white sm:p-10 lg:col-span-2">
            <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand-500/40 blur-3xl" />
            <h2 className="relative text-2xl font-semibold">Get in touch</h2>
            <p className="relative mt-2 text-sm text-white/65">We usually reply within a few hours.</p>

            <div className="relative mt-8 space-y-7">
              {info.map(({ icon: Icon, title, lines }) => (
                <div key={title} className="flex items-start gap-4">
                  <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-full bg-white/10"><Icon className="h-5 w-5 text-gold" /></span>
                  <div>
                    <h3 className="font-sans text-sm font-semibold">{title}</h3>
                    {lines.map((l) => <p key={l} className="mt-0.5 text-sm text-white/65">{l}</p>)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Form */}
          <div className="card p-8 sm:p-10 lg:col-span-3">
            <h2 className="text-2xl font-semibold">Send us a message</h2>
            <form className="mt-6 space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <div><label className="field-label">First name</label><input type="text" className="field" /></div>
                <div><label className="field-label">Last name</label><input type="text" className="field" /></div>
              </div>
              <div><label className="field-label">Email</label><input type="email" className="field" placeholder="you@example.com" /></div>
              <div>
                <label className="field-label">Topic</label>
                <select className="field">
                  <option>Order enquiry</option>
                  <option>Returns & refunds</option>
                  <option>Product question</option>
                  <option>Something else</option>
                </select>
              </div>
              <div><label className="field-label">Message</label><textarea rows="5" className="field resize-none" placeholder="How can we help?" /></div>
              <button type="button" className="btn-primary px-8 py-3.5"><Send className="h-4 w-4" /> Send message</button>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
