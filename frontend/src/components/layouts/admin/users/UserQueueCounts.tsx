interface UserQueueCountsProps {
  usertype: string;
  counts: { candidates: number; moderators: number; suspended: number };
}

export const UserQueueCounts = ({ usertype, counts }: UserQueueCountsProps) => (
  <>
  {usertype === 'REGULAR' && (
    <dl className="panel p-3">
      <dt className="text-caption text-fg-muted">Non-moderator users on this page</dt>
      <dd className="mt-1 text-num-lg font-bold tabular text-fg">{counts.candidates}</dd>
    </dl>
  )}
  {usertype === 'MODERATOR' && (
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
  </>
);
