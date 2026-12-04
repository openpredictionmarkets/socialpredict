import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../../helpers/AuthContent';
import {
  listAdminUsers,
  promoteUserToModerator,
  updateModeratorSuspension,
} from '../../../api/adminUsersApi';
import SiteTabs from '../../tabs/SiteTabs';
import AdminAddUser from './AddUser';
import { CHIP_CLASS } from '../../ui/Market';
import { InlineAlert } from '../../trade/TradeFields';
import type { AdminUser } from '../../../api/types';

const USER_QUEUE_PAGE_SIZE = 20;

const paginationButtonClass = 'btn btn-sm btn-secondary';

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

const roleBadgeClass = (user: AdminUser) => {
  if (user.usertype === 'ADMIN') return CHIP_CLASS.info;
  if (user.usertype === 'MODERATOR' && user.moderatorStatus === 'suspended') return CHIP_CLASS.no;
  if (user.usertype === 'MODERATOR') return CHIP_CLASS.yes;
  return CHIP_CLASS.neutral;
};

const moderatorLabel = (user: AdminUser) => {
  if (user.usertype !== 'MODERATOR') return 'not approved';
  return user.moderatorStatus || 'active';
};

const userMatchesTab = (user: AdminUser | null | undefined, usertype: string) => user?.usertype === usertype;

const UserQueueTab = ({ config }: { config: UserQueueConfig }) => {
  const { token } = useAuth();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [page, setPage] = useState(0);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [pendingUsername, setPendingUsername] = useState('');
  const [reasonByUsername, setReasonByUsername] = useState<Record<string, string>>({});
  const [searchQuery, setSearchQuery] = useState('');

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

  const loadUsers = useCallback(async ({ query = searchQuery, pageNumber = page }: { query?: string; pageNumber?: number } = {}) => {
    setError('');
    setIsLoading(true);
    try {
      const result = await listAdminUsers({
        token,
        usertype: config.usertype,
        query,
        limit: USER_QUEUE_PAGE_SIZE + 1,
        offset: pageNumber * USER_QUEUE_PAGE_SIZE,
      });
      const rows = result.users || [];
      const nextOffset = (pageNumber * USER_QUEUE_PAGE_SIZE) + USER_QUEUE_PAGE_SIZE;
      setUsers(rows.slice(0, USER_QUEUE_PAGE_SIZE));
      setHasNextPage(rows.length > USER_QUEUE_PAGE_SIZE || Number(result.total || 0) > nextOffset);
    } catch (err) {
      setError((err as Error).message || 'Failed to load user queue.');
      setUsers([]);
      setHasNextPage(false);
    } finally {
      setIsLoading(false);
    }
  }, [config.usertype, page, searchQuery, token]);

  useEffect(() => {
    setPage(0);
  }, [config.usertype, searchQuery]);

  useEffect(() => {
    if (!token) {
      return undefined;
    }

    const timeoutId = window.setTimeout(() => {
      loadUsers({ query: searchQuery, pageNumber: page });
    }, 300);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [config.usertype, loadUsers, page, searchQuery, token]);

  const reasonFor = (username: string) => reasonByUsername[username] || '';

  const setReasonFor = (username: string, reason: string) => {
    setReasonByUsername((current) => ({
      ...current,
      [username]: reason,
    }));
  };

  const updateUserInQueue = (updatedUser: AdminUser) => {
    setUsers((current) => {
      if (!userMatchesTab(updatedUser, config.usertype)) {
        return current.filter((user) => user.username !== updatedUser.username);
      }
      return current.map((user) => (
        user.username === updatedUser.username ? updatedUser : user
      ));
    });
  };

  const runUserAction = async (username: string, action: string) => {
    setError('');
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
      await loadUsers({ query: searchQuery, pageNumber: page });
      setReasonFor(username, '');
    } catch (err) {
      setError((err as Error).message || 'User action failed.');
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

      {config.usertype === 'REGULAR' && (
        <dl className="panel p-3">
          <dt className="text-caption text-fg-muted">Non-moderator users on this page</dt>
          <dd className="mt-1 text-num-lg font-bold tabular text-fg">{counts.candidates}</dd>
        </dl>
      )}
      {config.usertype === 'MODERATOR' && (
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="panel p-3">
            <dt className="text-caption text-fg-muted">Moderators on this page</dt>
            <dd className="mt-1 text-num-lg font-bold tabular text-fg">{counts.moderators}</dd>
          </div>
          <div className="panel p-3">
            <dt className="text-caption text-fg-muted">Suspended on this page</dt>
            <dd className="mt-1 text-num-lg font-bold tabular text-fg">{counts.suspended}</dd>
          </div>
        </dl>
      )}

      {error && (
        <InlineAlert>{error}</InlineAlert>
      )}

      <div className="panel min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle px-4 py-2.5">
          <div className="text-caption text-fg-muted tabular">
            Showing page {page + 1}
            {users.length > 0 && (
              <span className="ml-1.5 text-fg-secondary">
                ({page * USER_QUEUE_PAGE_SIZE + 1}-{page * USER_QUEUE_PAGE_SIZE + users.length})
              </span>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={isLoading || page === 0}
              onClick={() => setPage((current) => Math.max(0, current - 1))}
              className={paginationButtonClass}
            >
              Previous
            </button>
            <button
              type="button"
              disabled={isLoading || !hasNextPage}
              onClick={() => setPage((current) => current + 1)}
              className={paginationButtonClass}
            >
              Next
            </button>
          </div>
        </div>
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
            {users.map((user) => {
              const isModerator = user.usertype === 'MODERATOR';
              const isSuspended = isModerator && user.moderatorStatus === 'suspended';
              const isAdmin = user.usertype === 'ADMIN';
              const pending = pendingUsername === user.username;

              return (
                <tr key={user.username}>
                  <td className="min-w-[10rem] px-4 py-3 align-top">
                    <div className="font-semibold text-fg wrap-anywhere">{user.displayName || user.username}</div>
                    <div className="font-mono text-caption text-fg-muted">{user.username}</div>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <span className={roleBadgeClass(user)}>
                      {user.usertype}
                    </span>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="whitespace-nowrap font-medium text-fg first-letter:uppercase">{moderatorLabel(user)}</div>
                    {user.moderatorSuspensionReason && (
                      <div className="mt-1 text-caption text-fg-secondary">
                        {user.moderatorSuspensionReason}
                      </div>
                    )}
                    {user.moderatorSuspendedAt && (
                      <div className="mt-1 text-caption text-fg-muted">
                        Suspended {new Date(user.moderatorSuspendedAt).toLocaleString()}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 align-top">
                    <input
                      type="text"
                      value={reasonFor(user.username)}
                      onChange={(event) => setReasonFor(user.username, event.target.value)}
                      placeholder="Reason for audit log"
                      aria-label={`Reason for ${user.username}`}
                      className="input h-9 w-56"
                    />
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="flex flex-wrap gap-2">
                      {!isAdmin && !isModerator && (
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => runUserAction(user.username, 'promote')}
                          className="btn btn-sm btn-yes"
                        >
                          Approve moderator
                        </button>
                      )}
                      {isModerator && !isSuspended && (
                        <button
                          type="button"
                          disabled={pending || !reasonFor(user.username).trim()}
                          onClick={() => runUserAction(user.username, 'suspend')}
                          className="btn btn-sm btn-danger"
                        >
                          Suspend
                        </button>
                      )}
                      {isModerator && isSuspended && (
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => runUserAction(user.username, 'unsuspend')}
                          className="btn btn-sm btn-secondary"
                        >
                          Unsuspend
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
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
