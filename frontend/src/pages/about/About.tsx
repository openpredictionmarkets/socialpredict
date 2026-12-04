import React from 'react';
import Icon from '../../components/ui/Icon';
import type { ReactNode } from 'react';

const REPO = 'https://github.com/openpredictionmarkets/socialpredict';

const LINKS = [
  { href: REPO, icon: 'github', title: 'Star us on GitHub', detail: 'Follow development and support the project.' },
  { href: `${REPO}/issues`, icon: 'alert', title: 'Report an issue', detail: 'Found a bug or have an idea? Open an issue.' },
  { href: `${REPO}/blob/main/README.md`, icon: 'layers', title: 'Run your own instance', detail: 'Deploy SocialPredict for your community.' },
];

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className='grid gap-2 border-t border-border-subtle pt-6 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-8'>
    <h2 className='text-body font-bold text-fg'>{title}</h2>
    <div className='space-y-3'>{children}</div>
  </section>
);

const MISSION = [
  'Help communities forecast outcomes efficiently.',
  'Build deeper understanding of the domains they care about.',
  'Make it easy to exchange valuable insights.',
];

function About() {
  return (
    <div className='mx-auto w-full max-w-6xl space-y-10'>
      <header className='max-w-3xl space-y-4'>
        <h1 className='text-[2rem] font-bold leading-[1.1] tracking-[-0.03em] text-fg sm:text-[2.75rem]'>About SocialPredict</h1>
        <p className='text-[1.125rem] leading-relaxed text-fg-secondary sm:text-[1.25rem]'>
          Open-source prediction markets that help communities turn their collective knowledge into sharper forecasts.
        </p>
      </header>

      <div className='grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start'>
        <article className='space-y-6 text-body text-fg-secondary'>
          <Section title='Why prediction markets'>
            <p>
              Unlike polls, prediction markets reward accuracy. Participants put a stake behind what they believe is true, which encourages careful research and
              reduces bias.
            </p>
          </Section>

          <Section title='Free and open source'>
            <p>SocialPredict is released under the MIT License, so anyone can deploy and adapt it for free.</p>
          </Section>

          <Section title='Built for communities'>
            <p>Run a market platform tailored to one field. For example, a photography community could:</p>
            <ul className='list-disc space-y-1 pl-5'>
              <li>Open the platform only to photographers and industry specialists.</li>
              <li>Trade on predictions about cameras, lenses and adjacent technology.</li>
            </ul>
          </Section>

          <Section title='Our mission'>
            <ol className='space-y-3'>
              {MISSION.map((item, i) => (
                <li key={item} className='flex gap-3'>
                  <span className='flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface-2 text-caption font-bold tabular text-fg'>{i + 1}</span>
                  <span>{item}</span>
                </li>
              ))}
            </ol>
          </Section>
        </article>

        <aside className='rounded-3xl border border-border-subtle bg-surface-1 p-5 lg:sticky lg:top-[5.75rem]' aria-labelledby='about-involved'>
          <h2 id='about-involved' className='mb-2 text-body font-bold text-fg'>Get involved</h2>
          <ul>
            {LINKS.map((link) => (
              <li key={link.href}>
                <a href={link.href} target='_blank' rel='noopener noreferrer' className='group -mx-2 flex items-center gap-3 rounded-xl px-2 py-3 hover:bg-surface-2'>
                  <span className='flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-fg-secondary group-hover:bg-surface-3 group-hover:text-fg'>
                    <Icon name={link.icon} size={18} />
                  </span>
                  <span className='min-w-0 flex-1'>
                    <span className='block text-body-sm font-semibold text-fg'>{link.title}</span>
                    <span className='block text-caption text-fg-muted'>{link.detail}</span>
                  </span>
                  <Icon name='external' size={16} className='shrink-0 text-fg-muted group-hover:text-fg' />
                  <span className='sr-only'>(opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}

export default About;
