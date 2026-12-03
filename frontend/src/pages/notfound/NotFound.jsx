import React from 'react';
import { Link } from 'react-router-dom';

const NotFound = () => (
  <div className='mx-auto flex max-w-md flex-col items-start gap-4 py-16'>
    <p className='text-caption font-semibold tabular text-fg-muted'>404</p>
    <h1 className='page-title'>Page not found</h1>
    <p className='text-body text-fg-secondary'>The page you’re looking for doesn’t exist or has moved.</p>
    <div className='flex flex-wrap gap-2'>
      <Link to='/markets' className='btn btn-primary'>
        Browse markets
      </Link>
      <Link to='/' className='btn btn-secondary'>
        Go home
      </Link>
    </div>
  </div>
);

export default NotFound;
