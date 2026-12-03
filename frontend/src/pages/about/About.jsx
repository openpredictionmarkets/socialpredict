import React from 'react';
import Icon from '../../components/ui/Icon';

const REPO = 'https://github.com/openpredictionmarkets/socialpredict';

const LINKS = [
  { href: REPO, icon: 'github', title: 'Star us on GitHub', detail: 'Follow development and support the project.' },
  { href: `${REPO}/issues`, icon: 'alert', title: 'Report an issue', detail: 'Found a bug or have an idea? Open an issue.' },
  { href: `${REPO}/blob/main/README.md`, icon: 'layers', title: 'Run your own instance', detail: 'Deploy SocialPredict for your community.' },
];

const Section = ({ title, children }) => (
  <section className='space-y-2'>
    <h2 className='section-title'>{title}</h2>
    {children}
  </section>
);

function About() {
  return (
    <article className='mx-auto max-w-prose space-y-10 text-body text-fg-secondary'>
      <header className='space-y-3'>
        <h1 className='page-title'>About SocialPredict</h1>
        <p className='text-title-sm font-normal text-fg-secondary'>
          Open-source prediction markets that help communities turn their collective knowledge into sharper forecasts.
        </p>
      </header>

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
        <ul className='list-disc space-y-1 pl-5'>
          <li>Help communities forecast outcomes efficiently.</li>
          <li>Build deeper understanding of the domains they care about.</li>
          <li>Make it easy to exchange valuable insights.</li>
        </ul>
      </Section>

      <Section title='Get involved'>
        <ul className='divide-y divide-border-subtle rounded-2xl border border-border-subtle bg-surface-1'>
          {LINKS.map((link) => (
            <li key={link.href}>
              <a href={link.href} target='_blank' rel='noopener noreferrer' className='group flex items-center gap-4 px-4 py-3 hover:bg-surface-2'>
                <Icon name={link.icon} size={20} className='shrink-0 text-fg-muted' />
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
      </Section>
    </article>
  );
}

export default About;
