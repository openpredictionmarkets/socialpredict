import { CHIP_CLASS } from '../../../ui/Market';
import type { AdminUser } from '../../../../api/types';

export type UserAction = 'promote' | 'suspend' | 'unsuspend';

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

interface UserQueueRowProps {
  user: AdminUser;
  reason: string;
  pending: boolean;
  onReasonChange: (reason: string) => void;
  onAction: (action: UserAction) => void;
}

export const UserQueueRow = ({ user, reason, pending, onReasonChange, onAction }: UserQueueRowProps) => {
  const isModerator = user.usertype === 'MODERATOR';
  const isSuspended = isModerator && user.moderatorStatus === 'suspended';
  const isAdmin = user.usertype === 'ADMIN';

  return (
    <tr>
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
          value={reason}
          onChange={(event) => onReasonChange(event.target.value)}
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
              onClick={() => onAction('promote')}
              className="btn btn-sm btn-yes"
            >
              Approve moderator
            </button>
          )}
          {isModerator && !isSuspended && (
            <button
              type="button"
              disabled={pending || !reason.trim()}
              onClick={() => onAction('suspend')}
              className="btn btn-sm btn-danger"
            >
              Suspend
            </button>
          )}
          {isModerator && isSuspended && (
            <button
              type="button"
              disabled={pending}
              onClick={() => onAction('unsuspend')}
              className="btn btn-sm btn-secondary"
            >
              Unsuspend
            </button>
          )}
        </div>
      </td>
    </tr>
  );
};
