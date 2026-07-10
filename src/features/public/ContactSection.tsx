import { Mail, Phone, MapPin, Clock } from 'lucide-react';

export function ContactSection() {
  return (
    <section id="contact" className="py-16 bg-white dark:bg-dark-surface">
      <div className="max-w-5xl mx-auto px-4">
        <h2 className="font-display font-bold text-heading-xl text-neutral-900 dark:text-slate-100 mb-3 text-center">
          Contact Us
        </h2>
        <p className="text-body-lg text-neutral-500 dark:text-slate-400 mb-12 text-center">
          Have questions? We're here to help.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {[
            {
              icon: <Mail size={22} className="text-primary-600 dark:text-primary-400" />,
              label: 'Email',
              value: 'library@institution.edu',
              href: 'mailto:library@institution.edu',
            },
            {
              icon: <Phone size={22} className="text-primary-600 dark:text-primary-400" />,
              label: 'Phone',
              value: '+1 (555) 123-4567',
              href: 'tel:+15551234567',
            },
            {
              icon: <MapPin size={22} className="text-primary-600 dark:text-primary-400" />,
              label: 'Address',
              value: 'Main Library Building, Campus Road',
              href: undefined,
            },
            {
              icon: <Clock size={22} className="text-primary-600 dark:text-primary-400" />,
              label: 'Hours',
              value: 'Mon–Fri: 8AM–8PM · Sat: 9AM–5PM',
              href: undefined,
            },
          ].map(item => (
            <div key={item.label} className="flex items-start gap-4 p-5 rounded-xl border border-neutral-100 dark:border-slate-700 bg-neutral-50 dark:bg-dark-base">
              <div className="w-10 h-10 rounded-lg bg-primary-50 dark:bg-slate-700 flex items-center justify-center shrink-0">
                {item.icon}
              </div>
              <div>
                <p className="text-label font-medium text-neutral-500 dark:text-slate-400 mb-0.5">{item.label}</p>
                {item.href ? (
                  <a href={item.href} className="text-body-md text-primary-600 dark:text-primary-400 hover:underline">
                    {item.value}
                  </a>
                ) : (
                  <p className="text-body-md text-neutral-700 dark:text-slate-200">{item.value}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
