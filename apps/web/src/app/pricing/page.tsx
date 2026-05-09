import Link from 'next/link';
import { Check } from 'lucide-react';
import { Button } from '@pdforge/ui';

const tiers = [
  {
    name: 'Free',
    price: '$0',
    blurb: 'For light, occasional use.',
    features: [
      '25 MB file size limit',
      '10 jobs per hour',
      'Most tools, no signup needed',
      'Files auto-delete after 2 hours',
    ],
    cta: 'Start using',
    href: '/',
  },
  {
    name: 'Pro',
    price: '$9',
    period: '/ month',
    blurb: 'For everyday document work.',
    features: [
      '200 MB file size limit',
      '60 jobs per hour',
      'OCR + Office conversions',
      'PDF/A archival profiles',
      'Priority queue',
      'Email support',
    ],
    cta: 'Start trial',
    href: '/sign-up',
    highlight: true,
  },
];

export default function PricingPage() {
  return (
    <div className="container-narrow py-16">
      <div className="text-center">
        <h1 className="text-4xl font-semibold tracking-tight">Pricing</h1>
        <p className="mt-2 text-muted-foreground">Simple. Cancel anytime. No surprise charges.</p>
      </div>
      <div className="mx-auto mt-10 grid max-w-4xl gap-6 sm:grid-cols-2">
        {tiers.map((tier) => (
          <div
            key={tier.name}
            className={`rounded-2xl border bg-card p-8 ${tier.highlight ? 'border-primary shadow-lg' : ''}`}
          >
            <h3 className="text-xl font-semibold">{tier.name}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{tier.blurb}</p>
            <div className="mt-6 flex items-baseline gap-1">
              <span className="text-4xl font-semibold tracking-tight">{tier.price}</span>
              {tier.period ? <span className="text-muted-foreground">{tier.period}</span> : null}
            </div>
            <ul className="mt-6 space-y-2">
              {tier.features.map((f) => (
                <li key={f} className="flex items-start gap-2 text-sm">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
            <Button asChild size="lg" className="mt-8 w-full" variant={tier.highlight ? 'default' : 'outline'}>
              <Link href={tier.href}>{tier.cta}</Link>
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
