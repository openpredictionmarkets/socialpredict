import { CoinAmount } from '../../ui/Market';
import MarketAbout from '../MarketAbout';
import { PANEL } from '../DetailKit';
import { formatDate, formatNumber } from '../../../utils/format';
import type { ComponentProps, ReactNode } from 'react';

interface GroupedAboutPanelProps {
  description: string;
  amendments: ComponentProps<typeof MarketAbout>['amendments'];
  createdAt: string | undefined;
  closeDate: string | undefined;
  closed: boolean;
  answerCount: number;
  volume: number;
  dust: number;
}

const Fact = ({ label, children }: { label: ReactNode; children?: ReactNode }) => (
  <div className='min-w-0'>
    <dt className='text-caption text-fg-muted'>{label}</dt>
    <dd className='mt-0.5 truncate text-body-sm font-semibold text-fg'>{children}</dd>
  </div>
);

export const GroupedAboutPanel = ({ description, amendments, createdAt, closeDate, closed, answerCount, volume, dust }: GroupedAboutPanelProps) => (
  <section className={`${PANEL} space-y-6 p-5 sm:p-6`}>
    <MarketAbout description={description} amendments={amendments} canAmend={false} />
    <dl className='grid grid-cols-2 gap-x-6 gap-y-4 border-t border-border-subtle pt-5 sm:grid-cols-4'>
      <Fact label='Created'>{createdAt ? formatDate(createdAt) : '—'}</Fact>
      <Fact label={closed ? 'Closed' : 'Closes'}>{closeDate ? formatDate(closeDate) : '—'}</Fact>
      <Fact label='Answers'>{formatNumber(answerCount)}</Fact>
      {dust > 0 ? <Fact label='Dust'><CoinAmount value={dust} /></Fact> : <Fact label='Volume'><CoinAmount value={Math.round(volume)} compact /></Fact>}
    </dl>
  </section>
);
