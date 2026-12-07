import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../../../helpers/AuthContent';
import { emptyPendingAdminReviewCounts, reviewCountsQuery } from '../../../../api/adminReviewCountsApi';

// The counts wait 1.5 s so the open queue's own requests go first.
export const useReviewWorkCounts = () => {
  const { token } = useAuth();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setReady(true), 1500);
    return () => window.clearTimeout(timeoutId);
  }, []);

  const query = useQuery(reviewCountsQuery(token, ready));
  if (!token || query.isError) return emptyPendingAdminReviewCounts;
  return query.data ?? emptyPendingAdminReviewCounts;
};
