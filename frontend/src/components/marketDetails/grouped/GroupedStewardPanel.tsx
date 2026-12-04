import Icon from '../../ui/Icon';
import { AddAnswerForm, AnswerReview, GroupAmendmentForm } from '../../marketGroups/GroupedStewardTools';
import { PANEL } from '../DetailKit';
import type { GroupAnswer } from './groupAnswers';

interface GroupedStewardPanelProps {
  isSteward: boolean;
  groupId: number;
  token: string | null | undefined;
  autoApproveAnswerAdditions: boolean | undefined;
  answers: GroupAnswer[];
  addAnswerCost: number;
  canResolve: boolean;
  canManageAnswerAdditions: boolean;
  canProposeAnswerAddition: boolean;
  canProposeDescriptionAmendment: boolean;
  onResolve: () => void;
  onChanged: () => void;
}

export const GroupedStewardPanel = ({
  isSteward,
  groupId,
  token,
  autoApproveAnswerAdditions,
  answers,
  addAnswerCost,
  canResolve,
  canManageAnswerAdditions,
  canProposeAnswerAddition,
  canProposeDescriptionAmendment,
  onResolve,
  onChanged,
}: GroupedStewardPanelProps) => (
  <section aria-labelledby='steward-heading' className={`${PANEL} space-y-4 p-5 sm:p-6`}>
    <div className='flex flex-wrap items-center justify-between gap-3'>
      <h2 id='steward-heading' className='section-title'>
        {isSteward ? 'Steward tools' : 'Moderator tools'}
      </h2>
      {canResolve && (
        <button type='button' className='btn btn-secondary' onClick={onResolve}>
          <Icon name='check' size={18} />
          Resolve market
        </button>
      )}
    </div>
    {canManageAnswerAdditions && <AnswerReview groupId={groupId} token={token} initialAutoApprove={autoApproveAnswerAdditions} onChanged={onChanged} />}
    {canProposeAnswerAddition && (
      <AddAnswerForm
        groupId={groupId}
        token={token}
        canManage={canManageAnswerAdditions}
        autoApprove={Boolean(autoApproveAnswerAdditions)}
        cost={addAnswerCost}
        onAdded={onChanged}
      />
    )}
    {canProposeDescriptionAmendment && <GroupAmendmentForm token={token} answers={answers} />}
  </section>
);
