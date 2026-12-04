import { useEffect, useState } from 'react';
import { useAuth } from '../../../../helpers/AuthContent';
import { emptyPendingAdminReviewCounts, getPendingAdminReviewCounts } from '../../../../api/adminReviewCountsApi';

export const useReviewWorkCounts = () => {
  const { token } = useAuth();
  const [counts, setCounts] = useState(emptyPendingAdminReviewCounts);

  useEffect(() => {
    if (!token) {
      setCounts(emptyPendingAdminReviewCounts);
      return undefined;
    }

    let ignore = false;
    const loadCounts = async () => {
      try {
        const nextCounts = await getPendingAdminReviewCounts({ token });
        if (ignore) return;
        setCounts(nextCounts);
        window.dispatchEvent(new CustomEvent('socialpredict:admin-review-counts', { detail: nextCounts }));
      } catch {
        if (!ignore) {
          setCounts(emptyPendingAdminReviewCounts);
          window.dispatchEvent(new CustomEvent('socialpredict:admin-review-counts', { detail: emptyPendingAdminReviewCounts }));
        }
      }
    };

    const initialTimeoutId = window.setTimeout(loadCounts, 1500);
    const intervalId = window.setInterval(loadCounts, 60000);
    return () => {
      ignore = true;
      window.clearTimeout(initialTimeoutId);
      window.clearInterval(intervalId);
    };
  }, [token]);

  return counts;
};
