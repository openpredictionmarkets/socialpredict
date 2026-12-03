import React, { Suspense, lazy } from 'react';
import { Link, Route, Switch } from 'react-router-dom';
import '@fontsource-variable/onest';
import '@fontsource-variable/archivo/standard.css';

const MarketsA = lazy(() => import('./a/MarketsA'));
const MarketA = lazy(() => import('./a/MarketA'));
const MarketsB = lazy(() => import('./b/MarketsB'));
const MarketB = lazy(() => import('./b/MarketB'));

const Index = () => (
  <main className='mx-auto max-w-xl px-6 py-16 text-fg'>
    <h1 className='text-[28px] font-bold'>Redesign directions</h1>
    <p className='mt-2 text-fg-secondary'>Read-only mockups on live data.</p>
    <ul className='mt-8 space-y-3'>
      <li><Link className='link text-[18px]' to='/mock/a'>A · Exchange grid</Link></li>
      <li><Link className='link text-[18px]' to='/mock/b'>B · Bold board</Link></li>
    </ul>
  </main>
);

const MockRoutes = () => (
  <div className='min-h-dvh bg-canvas'>
    <Suspense fallback={null}>
      <Switch>
        <Route exact path='/mock' component={Index} />
        <Route exact path='/mock/a' render={() => <MarketsA base='/mock/a' />} />
        <Route exact path='/mock/a/markets/:marketId' render={() => <MarketA base='/mock/a' />} />
        <Route exact path='/mock/b' render={() => <MarketsB base='/mock/b' />} />
        <Route exact path='/mock/b/markets/:marketId' render={() => <MarketB base='/mock/b' />} />
      </Switch>
    </Suspense>
  </div>
);

export default MockRoutes;
