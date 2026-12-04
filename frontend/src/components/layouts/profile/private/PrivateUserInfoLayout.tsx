import React, { useState } from 'react';
import ProfileModal from '../../../buttons/profile/ProfileModal';
import EmojiSelector from '../../../buttons/profile/EmojiSelector';
import DescriptionSelector from '../../../buttons/profile/DescriptionSelector';
import DisplayNameSelector from '../../../buttons/profile/DisplayNameSelector';
import PersonalLinksSelector from '../../../buttons/profile/PersonalLinksSelector';
import Icon from '../../../ui/Icon';
import { Avatar } from '../../../ui/Market';
import { PersonalLinks } from '../ProfileKit';
import type { PrivateProfile } from '../../../../api/types';
import type { PersonalLinks as PersonalLinkValues } from '../../../buttons/profile/PersonalLinksSelector';

const PrivateUserInfoLayout = ({ userData }: { userData: PrivateProfile }) => {

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [modalType, setModalType] = useState('');
    const [personalEmoji, setPersonalEmoji] = useState(userData ? userData.personalEmoji : '');
    const [personalDisplayName, setPersonalDisplayName] = useState(userData ? userData.displayname : '');
    const [personalDescription, setPersonalDescription] = useState(userData ? userData.description : '');
    const [personalLinks, setPersonalLinks] = useState({
        personalLink1: userData?.personalink1 || '',
        personalLink2: userData?.personalink2 || '',
        personalLink3: userData?.personalink3 || '',
        personalLink4: userData?.personalink4 || ''
    });

    const handleEditClick = (type: string) => {
        setIsModalOpen(true);
        setModalType(type);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
    };

    const handleSaveEmoji = (emoji: string) => {
        setPersonalEmoji(emoji);
        handleCloseModal();
    };

    const handleSaveDisplayName = (displayname: string) => {
        setPersonalDisplayName(displayname);
        handleCloseModal();
    };

    const handleSaveDescription = (description: string) => {
        setPersonalDescription(description);
        handleCloseModal();
    };

    const handleSavePersonalLinks = (newLinks: PersonalLinkValues) => {
        setPersonalLinks(prevLinks => ({
            ...prevLinks,
            ...newLinks
        }));
        handleCloseModal();
    };

    const getModalTitle = (type: string) =>
        (({ emoji: 'Change avatar emoji', displayname: 'Edit display name', description: 'Edit bio', links: 'Edit links' }) as Record<string, string>)[type] || '';

    const rows = [
        { label: 'Avatar', type: 'emoji', value: <Avatar emoji={personalEmoji} name={userData.username} size={32} /> },
        { label: 'Display name', type: 'displayname', value: personalDisplayName || <span className='text-fg-muted'>Not set</span> },
        { label: 'Bio', type: 'description', value: personalDescription ? <span className='whitespace-pre-line'>{personalDescription}</span> : <span className='text-fg-muted'>No bio yet</span> },
        { label: 'Links', type: 'links', value: <PersonalLinks links={Object.values(personalLinks)} /> },
        { label: 'Username', value: <span className='font-mono'>{userData.username}</span>, hint: 'Usernames are permanent.' },
    ];

    return (
        <section aria-labelledby='profile-details-title' className='space-y-3'>
            <h2 id='profile-details-title' className='sr-only'>Profile details</h2>
            <dl className='divide-y divide-border-subtle rounded-2xl border border-border-subtle bg-surface-1'>
                {rows.map((item) => (
                    <div key={item.label} className='grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3 sm:grid-cols-[9rem_minmax(0,1fr)_auto]'>
                        <dt className='text-body-sm text-fg-muted'>{item.label}</dt>
                        <dd className='col-span-2 row-start-2 min-w-0 text-body text-fg wrap-anywhere sm:col-span-1 sm:row-start-auto'>
                            {item.value}
                            {item.hint && <span className='block text-caption text-fg-muted'>{item.hint}</span>}
                        </dd>
                        {item.type ? (
                            <dd className='col-start-2 row-start-1 sm:col-start-auto sm:row-start-auto'>
                                <button type='button' onClick={() => handleEditClick(item.type)} className='btn btn-ghost btn-sm' aria-label={`Edit ${item.label.toLowerCase()}`}>
                                    <Icon name='edit' size={16} />
                                    <span aria-hidden='true'>Edit</span>
                                </button>
                            </dd>
                        ) : (
                            <dd className='hidden sm:block' aria-hidden='true' />
                        )}
                    </div>
                ))}
            </dl>
            <ProfileModal isOpen={isModalOpen} onClose={handleCloseModal} title={getModalTitle(modalType)}>
                {modalType === 'emoji' && <EmojiSelector currentEmoji={personalEmoji} onSave={handleSaveEmoji} />}
                {modalType === 'displayname' && <DisplayNameSelector current={personalDisplayName} onSave={handleSaveDisplayName} />}
                {modalType === 'description' && <DescriptionSelector current={personalDescription} onSave={handleSaveDescription} />}
                {modalType === 'links' && <PersonalLinksSelector onSave={handleSavePersonalLinks} initialLinks={personalLinks} />}
            </ProfileModal>
        </section>
    );
};

export default PrivateUserInfoLayout;
