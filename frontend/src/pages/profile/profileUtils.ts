import { CHIP_CLASS } from '../../components/ui/Market';

export const formatTimestamp = (value: string | null | undefined) => (value ? new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '');
export const REVIEW_CHIP: Record<string, string> = { pending: CHIP_CLASS.warning, approved: CHIP_CLASS.yes, rejected: CHIP_CLASS.no };
export const sentence = (text: string | null | undefined) => String(text || '').charAt(0).toUpperCase() + String(text || '').slice(1);

export const PROFILE_PAGE_SIZE = 20;
export const pagedRows = <T,>(rows: T[] = [], page = 0) => {
  const total = rows.length;
  const maxPage = Math.max(0, Math.ceil(total / PROFILE_PAGE_SIZE) - 1);
  const currentPage = Math.min(Math.max(0, page), maxPage);
  const start = currentPage * PROFILE_PAGE_SIZE;
  return {
    currentPage,
    start,
    total,
    rows: rows.slice(start, start + PROFILE_PAGE_SIZE),
    hasPrevious: currentPage > 0,
    hasNext: start + PROFILE_PAGE_SIZE < total,
  };
};
