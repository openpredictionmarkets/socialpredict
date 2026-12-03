import React from 'react';
import { Link } from 'react-router-dom';

const NotFound = () => (
  <div className='mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center sm:py-24'>
    <p className='text-[4.5rem] font-bold leading-none tracking-[-0.04em] tabular-nums text-fg-muted/40 sm:text-[6rem]' aria-hidden='true'>404</p>
    <h1 className='page-title'>Page not found</h1>
    <p className='text-body text-fg-secondary'>The page you’re looking for doesn’t exist or has moved.</p>
    <div className='mt-2 flex flex-wrap justify-center gap-2'>
      <Link to='/markets' className='btn btn-primary btn-lg'>
        Browse markets
      </Link>
      <Link to='/' className='btn btn-secondary btn-lg'>
        Go home
      </Link>
    </div>
  </div>
);

export default NotFound;
