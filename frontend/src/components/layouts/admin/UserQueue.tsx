import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../../api/queryKeys';
import { usePagedSearchQuery } from '../../../hooks/usePagedSearchQuery';
import { useAuth } from '../../../helpers/AuthContent';
import {
  listAdminUsers,
  promoteUserToModerator,
  updateModeratorSuspension,
} from '../../../api/adminUsersApi';
import SiteTabs from '../../tabs/SiteTabs';
import AdminAddUser from './AddUser';
import { InlineAlert } from '../../trade/TradeFields';
import { UserQueueCounts } from './users/UserQueueCounts';
import { UserQueuePager } from './users/UserQueuePager';
import { UserQueueRow } from './users/UserQueueRow';

import type { AdminUser, AdminUsersResponse } from '../../../api/types';
import type { UserAction } from './users/UserQueueRow';

const USER_QUEUE_PAGE_SIZE = 20;

const userQueueTabs = [
  {
    label: 'Non-Moderators',
    usertype: 'REGULAR',
    emptyMessage: 'No non-moderator users found.',
    searchPlaceholder: 'Search non-moderators by username, display name, or email',
  },
  {
    label: 'Moderators',
    usertype: 'MODERATOR',
    emptyMessage: 'No moderators found.',
    searchPlaceholder: 'Search moderators by username, display name, or email',
  },
];

type UserQueueConfig = (typeof userQueueTabs)[number];

const userMatchesTab = (user: AdminUser | null | undefined, usertype: string) => user?.usertype === usertype;

const toPage = (result: AdminUsersResponse, page: number) => ({
  users: (result.users || []).slice(0, USER_QUEUE_PAGE_SIZE),
  hasNextPage: (result.users || []).length > USER_QUEUE_PAGE_SIZE || Number(result.total || 0) > (page + 1) * USER_QUEUE_PAGE_SIZE,
});

const UserQueueTab = ({ config }: { config: UserQueueConfig }) => {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState('');
  const [pendingUsername, setPendingUsername] = useState('');
  const [reasonByUsername, setReasonByUsername] = useState<Record<string, string>>({});

  const { query, search: searchQuery, setSearch: setSearchQuery, page, setPage, patch } = usePagedSearchQuery({
    filter: config.usertype,
    queryKey: (params) => queryKeys.adminUsers(params),
    fetchPage: ({ filter, search, page: pageNumber }) => listAdminUsers({
      token,
      usertype: filter,
      query: search,
      limit: USER_QUEUE_PAGE_SIZE + 1,
      offset: pageNumber * USER_QUEUE_PAGE_SIZE,
    }).then((result) => toPage(result, pageNumber)),
    enabled: Boolean(token),
  });
  const users = useMemo(() => (!query.isError && query.data?.users) || [], [query.isError, query.data]);
  const hasNextPage = !query.isError && Boolean(query.data?.hasNextPage);
  const isLoading = query.isFetching;
  const error = actionError || (query.isError ? query.error.message || 'Failed to load user queue.' : '');

  const counts = useMemo(() => users.reduce((acc, user) => {
    if (user.usertype === 'MODERATOR') {
      acc.moderators += 1;
      if (user.moderatorStatus === 'suspended') {
        acc.suspended += 1;
      }
    } else if (user.usertype !== 'ADMIN') {
      acc.candidates += 1;
    }
    return acc;
  }, { candidates: 0, moderators: 0, suspended: 0 }), [users]);

  const reasonFor = (username: string) => reasonByUsername[username] || '';

  const setReasonFor = (username: string, reason: string) => {
    setReasonByUsername((current) => ({
      ...current,
      [username]: reason,
    }));
  };

  const updateUserInQueue = (updatedUser: AdminUser) => patch((data) => ({
    ...data,
    users: userMatchesTab(updatedUser, config.usertype)
      ? data.users.map((user) => (user.username === updatedUser.username ? updatedUser : user))
      : data.users.filter((user) => user.username !== updatedUser.username),
  }));

  const runUserAction = async (username: string, action: UserAction) => {
    setActionError('');
    setPendingUsername(username);
    try {
      const reason = reasonFor(username);
      let updatedUser;
      if (action === 'promote') {
        updatedUser = await promoteUserToModerator({ token, username, reason });
      } else if (action === 'suspend') {
        updatedUser = await updateModeratorSuspension({ token, username, suspended: true, reason });
      } else {
        updatedUser = await updateModeratorSuspension({ token, username, suspended: false, reason });
      }
      updateUserInQueue(updatedUser);
      // Both user tabs, the stewardship moderator picker and the user's own cached profile.
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.admin('users') }),
        queryClient.invalidateQueries({ queryKey: queryKeys.user(username) }),
      ]);
      setReasonFor(username, '');
    } catch (err) {
      setActionError((err as Error).message || 'User action failed.');
    } finally {
      setPendingUsername('');
    }
  };

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      <div>
        <label htmlFor={`user-queue-search-${config.usertype}`} className="field-label">
          Search users
        </label>
        <div className="relative">
          <input
            id={`user-queue-search-${config.usertype}`}
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder={config.searchPlaceholder}
            className="input pr-10"
          />
          {isLoading && (
            <div aria-hidden="true" className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin rounded-full border-2 border-border-strong border-t-fg" />
          )}
        </div>
      </div>

      <UserQueueCounts usertype={config.usertype} counts={counts} />

      {error && (
        <InlineAlert>{error}</InlineAlert>
      )}

      <div className="panel min-w-0">
        <UserQueuePager
          page={page}
          pageSize={USER_QUEUE_PAGE_SIZE}
          visibleCount={users.length}
          hasNext={hasNextPage}
          loading={isLoading}
          onPrevious={() => setPage((current) => Math.max(0, current - 1))}
          onNext={() => setPage((current) => current + 1)}
        />
        <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-border-subtle text-left text-body-sm">
          <caption className="sr-only">{config.label}</caption>
          <thead className="text-caption font-medium text-fg-muted">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-medium">User</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Role</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Moderator</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Reason</th>
              <th scope="col" className="px-4 py-2.5 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {users.map((user) => (
              <UserQueueRow
                key={user.username}
                user={user}
                reason={reasonFor(user.username)}
                pending={pendingUsername === user.username}
                onReasonChange={(reason) => setReasonFor(user.username, reason)}
                onAction={(action) => runUserAction(user.username, action)}
              />
            ))}
            {!isLoading && users.length === 0 && (
              <tr>
                <td className="px-4 py-8 text-center text-fg-muted" colSpan={5}>
                  {config.emptyMessage}
                </td>
              </tr>
            )}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  );
};

function UserQueue({ defaultTab = 'Non-Moderators' }) {
  const tabsData = [
    ...userQueueTabs.map((tab) => ({
      label: tab.label,
      content: <UserQueueTab config={tab} />,
    })),
    {
      label: 'Add User',
      content: <AdminAddUser />,
    },
  ];

  return (
    <section className="min-w-0 space-y-5" aria-labelledby="user-governance-heading">
      <div>
        <h2 id="user-governance-heading" className="section-title">User governance</h2>
        <p className="mt-1 max-w-prose text-body-sm text-fg-secondary">
          Review users by moderator status and perform baseline moderator promotion or suspension actions.
        </p>
      </div>
      <SiteTabs tabs={tabsData} defaultTab={defaultTab} label="User governance sections" />
    </section>
  );
}

export default UserQueue;
