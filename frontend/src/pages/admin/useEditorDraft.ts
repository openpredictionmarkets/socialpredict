import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getJson } from '../../api/queryFetch';
import { queryKeys } from '../../api/queryKeys';

/**
 * Loads an editor's saved settings fresh on every visit and copies them into an editable draft exactly once,
 * so a background refetch can never overwrite edits in progress. A load error is handed to `setError`.
 */
export const useEditorDraft = ({ path, fallbackMessage, toDraft, initial, setError }) => {
  const query = useQuery({
    queryKey: queryKeys.admin('editor', path),
    queryFn: ({ signal }) => getJson(path, { signal, fallbackMessage }),
    staleTime: 0,
    gcTime: 0,
  });
  const [draft, setDraft] = useState(initial);
  const [seeded, setSeeded] = useState(false);
  if (!seeded && query.data !== undefined) {
    setSeeded(true);
    setDraft(toDraft(query.data));
  } else if (!seeded && query.isError) {
    setSeeded(true);
    setError(query.error.message || fallbackMessage);
  }
  return [draft, setDraft, query.isPending];
};
