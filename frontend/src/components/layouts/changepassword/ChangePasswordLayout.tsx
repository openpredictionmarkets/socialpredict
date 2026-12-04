import React, { useState, useContext } from 'react';
import { useHistory } from 'react-router-dom';
import { InlineAlert } from '../../trade/TradeFields';
import { AuthContext } from '../../../helpers/AuthContent';
import { authenticatedApiRequest } from '../../../api/httpClient';
import type { ChangeEvent, ChangeEventHandler, FormEvent } from 'react';

function ChangePasswordLayout() {
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const history = useHistory();  // Initialize useHistory hook
    const { logout } = useContext(AuthContext); // Use logout from AuthContext
    const changePasswordReasonMessages = {
        AUTHORIZATION_DENIED: 'Current password is incorrect.',
        VALIDATION_FAILED: 'New password must be 8-128 characters, include uppercase, lowercase, and a digit, contain no spaces, and differ from the current password.',
        INVALID_TOKEN: 'Your session has expired. Please log in again.',
        INVALID_REQUEST: 'Invalid password change request.',
    };

    const handleCurrentPasswordChange = (event: ChangeEvent<HTMLInputElement>) => {
        setCurrentPassword(event.target.value);
    };

    const handleNewPasswordChange = (event: ChangeEvent<HTMLInputElement>) => {
        setNewPassword(event.target.value);
    };

    const handleConfirmPasswordChange = (event: ChangeEvent<HTMLInputElement>) => {
        setConfirmPassword(event.target.value);
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError('');
        setSuccess('');

        if (newPassword !== confirmPassword) {
            setError("New passwords do not match.");
            return;
        }

        try {
            await authenticatedApiRequest('/v0/changepassword', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ currentPassword, newPassword }),
                fallbackMessage: 'Failed to change password',
                reasonMessages: changePasswordReasonMessages,
            });

            // Set success message
            setSuccess("Password changed successfully! Logging out. Please log in with your new password.");

            // Logout user and redirect to login page after a short delay
            setTimeout(() => {
                logout();
                history.push('/'); // Return to a real route with the login modal available
            }, 2000);  // Delay of 2000 milliseconds (2 seconds)
        } catch (err) {
            console.error('Failed to change password:', err);
            setError(capitalizeFirstChar((err as Error).message || 'Failed to change password'));
        }
    };

    const field = (id: string, label: string, value: string, onChange: ChangeEventHandler<HTMLInputElement>, autoComplete: string, describedBy?: string) => (
        <div>
            <label htmlFor={id} className='field-label'>{label}</label>
            <input
                id={id}
                name={id}
                type='password'
                value={value}
                onChange={onChange}
                autoComplete={autoComplete}
                aria-describedby={describedBy}
                required
                className='input'
            />
        </div>
    );

    return (
        <div className='mx-auto max-w-md space-y-6 pt-4 sm:pt-10'>
            <header className='space-y-2'>
                <h1 className='page-title'>Change your password</h1>
                <p className='text-body text-fg-secondary'>
                    You need to set a new password before continuing. You’ll be logged out afterwards so you can sign in with it.
                </p>
            </header>
            <form onSubmit={handleSubmit} className='space-y-5 rounded-3xl border border-border-subtle bg-surface-1 p-6 sm:p-7' noValidate>
                {field('current-password', 'Current password', currentPassword, handleCurrentPasswordChange, 'current-password')}
                <div>
                    {field('new-password', 'New password', newPassword, handleNewPasswordChange, 'new-password', 'new-password-requirements')}
                    <p id='new-password-requirements' className='field-hint'>
                        8–128 characters with an uppercase letter, a lowercase letter and a digit. No spaces.
                    </p>
                </div>
                {field('confirm-new-password', 'Confirm new password', confirmPassword, handleConfirmPasswordChange, 'new-password')}
                {error && <InlineAlert>{error}</InlineAlert>}
                {success && <InlineAlert tone='success'>{success}</InlineAlert>}
                <button type='submit' className='btn btn-primary btn-lg w-full' disabled={Boolean(success)}>
                    Save new password
                </button>
            </form>
        </div>
    );
}

// Utility function to capitalize the first character of a string
// TODO: Move to utils file if needed elsewhere /RR
function capitalizeFirstChar(str: string) {
  if (typeof str !== 'string' || str.length === 0) {
    return str; // Handle empty or non-string input
  }
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export default ChangePasswordLayout;
