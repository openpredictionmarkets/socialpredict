import { API_URL, DOMAIN_URL } from '../../../config';
import React, { useState } from 'react';
import SiteButton from '../../buttons/SiteButtons';
import { RegularInput } from '../../inputs/InputBar';
import Icon from '../../ui/Icon';
import { InlineAlert } from '../../trade/TradeFields';
import type { ChangeEvent, FormEvent } from 'react';
import type { AdminCreateUserResponse } from '../../../api/types';

function AdminAddUser() {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [copied, setCopied] = useState(false);

    const handleUsernameChange = (event: ChangeEvent<HTMLInputElement>) => {
        setUsername(event.target.value);
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError('');
        try {
          const token = localStorage.getItem('token');
            const response = await fetch(`${API_URL}/v0/admin/createuser`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                  'Authorization': `Bearer ${token}`,
                },
                body: JSON.stringify({ username })
            });
            if (!response.ok) {
                const errMessage = await response.text()
                throw new Error(`HTTP error! Status: ${response.status} Reason: ${errMessage}`);
            }
            const data: AdminCreateUserResponse = await response.json();
            setPassword(data.password);
        } catch (err) {
            console.error('Failed to create user:', err);
            setError((err as Error).message || 'Failed to create user');
        }
    };

    const handleCopyCredentials = () => {
        const credentials = `${DOMAIN_URL} \n Username: ${username}\nPassword: ${password}`;
        navigator.clipboard.writeText(credentials).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);  // Notification timeout
        });
    };

    const handleReset = () => {
        setUsername('');
        setPassword('');
        setError('');
        setCopied(false);
    };

    return (
        <div className="max-w-xl space-y-4">
            <h3 className="text-title-sm font-semibold text-fg">Create user</h3>
            <form onSubmit={handleSubmit} className="space-y-3">
                <div>
                    <label htmlFor="admin-add-username" className="field-label">Username</label>
                    <div className="flex flex-col gap-2 sm:flex-row">
                        <div className="min-w-0 flex-1">
                            <RegularInput
                                id="admin-add-username"
                                type="text"
                                value={username}
                                onChange={handleUsernameChange}
                                placeholder="All lowercase letters and numbers"
                                autoComplete="off"
                                required
                            />
                        </div>
                        <SiteButton type="submit">
                            Add user
                        </SiteButton>
                    </div>
                </div>
            </form>
            {password && (
                <div className="panel panel-pad space-y-4">
                    <dl className="space-y-1 font-mono text-body-sm">
                        <div className="flex gap-2"><dt className="text-fg-muted">Username:</dt><dd className="min-w-0 text-fg wrap-anywhere">{username}</dd></div>
                        <div className="flex gap-2"><dt className="text-fg-muted">Password:</dt><dd className="min-w-0 text-fg wrap-anywhere">{password}</dd></div>
                    </dl>
                    <div className="flex flex-wrap items-center gap-2">
                        <button type="button" onClick={handleCopyCredentials} className="btn btn-sm btn-secondary">
                            <Icon name={copied ? 'check' : 'key'} size={16} />
                            {copied ? 'Copied' : 'Copy credentials'}
                        </button>
                        <button type="button" onClick={handleReset} className="btn btn-sm btn-ghost">
                            Add another user
                        </button>
                        <span role="status" className="sr-only">{copied ? 'Credentials copied' : ''}</span>
                    </div>
                </div>
            )}

            {error && <InlineAlert>{error}</InlineAlert>}
        </div>
    );
}

export default AdminAddUser;
