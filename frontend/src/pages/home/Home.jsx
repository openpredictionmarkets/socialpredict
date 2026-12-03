import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../api/httpClient';
import LoadingSpinner from '../../components/loaders/LoadingSpinner';
import { EmptyState } from '../../components/markets/MarketList';

function Home() {
  const [content, setContent] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/v0/content/home', { fallbackMessage: 'Failed to load homepage content.' })
      .then((home) => setContent({ title: home.title, html: home.html, version: home.version }))
      .catch((error) => console.error('Failed to load homepage content:', error))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label='Loading home page' />;
  if (!content) return <EmptyState title='The home page could not be loaded'>Try refreshing the page in a moment.</EmptyState>;

  // HTML comes from the admin CMS editor, which sanitises it server-side.
  return <div className='cms-content mx-auto max-w-3xl' dangerouslySetInnerHTML={{ __html: content.html }} />;
}

export default Home;
