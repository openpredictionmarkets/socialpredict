import React, { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import { apiRequest } from '../api/httpClient';
import { authStorage } from '../api/authStorage';
import { useQueryClient } from '@tanstack/react-query';
import { privateProfileQuery } from '../api/userQueries';
import type { LoginResponse } from '../api/types';

interface AuthState {
    isLoggedIn: boolean;
    token: string | null;
    username: string | null;
    usertype: string | null;
    moderatorStatus: string | null;
    changePasswordNeeded: boolean | null;
}

export interface LoginResult {
    success: boolean;
    mustChangePassword: boolean;
}

// The default value (used only outside the provider) has no token and no-op actions.
export interface AuthContextValue extends Omit<AuthState, 'token'> {
    token?: string | null;
    setUsername?: (username: string) => void;
    login: (username: string, password: string) => Promise<LoginResult> | void;
    logout: () => void;
}

const decodeJwtPayload = (token: string | null): { username?: string } | null => {
    if (!token) return null;

    try {
        const [, payload] = token.split('.');
        if (!payload) return null;

        const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
        const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), '=');
        return JSON.parse(window.atob(padded));
    } catch (error) {
        console.error('Failed to decode JWT payload:', error);
        return null;
    }
};

const getStoredAuthState = (): AuthState => {
    const token = authStorage.getToken();
    const tokenPayload = decodeJwtPayload(token);
    const storedUsername = authStorage.getUsername();
    const normalizedUsername = storedUsername && storedUsername !== 'undefined'
        ? storedUsername
        : tokenPayload?.username || null;

    return {
        isLoggedIn: Boolean(token),
        token,
        username: normalizedUsername,
        usertype: authStorage.getUsertype(),
        moderatorStatus: authStorage.getModeratorStatus(),
        changePasswordNeeded: false,
    };
};

const AuthContext = createContext<AuthContextValue>({
    username: null,
    setUsername: () => {},
    isLoggedIn: false,
    usertype: null,
    moderatorStatus: null,
    changePasswordNeeded: true, // Default to true until login confirms otherwise
    login: () => {},
    logout: () => {},
});

const useAuth = () => useContext(
    AuthContext
);

const AuthProvider = ({ children }: { children: ReactNode }) => {
    const [authState, setAuthState] = useState(getStoredAuthState);
    const queryClient = useQueryClient();

    const loginReasonMessages: Record<string, string> = {
        AUTHORIZATION_DENIED: 'Invalid username or password.',
        VALIDATION_FAILED: 'Username must use lowercase letters and numbers, and password cannot be empty.',
        INVALID_REQUEST: 'Invalid login request.',
        INVALID_TOKEN: 'Your session is invalid. Please try again.',
        PASSWORD_CHANGE_REQUIRED: 'Password change required before continuing.',
    };

    useEffect(() => {
        if (authState.isLoggedIn && authState.usertype) {
            // Redirect or perform other actions based on usertype
        }
    }, [authState.isLoggedIn, authState.usertype]);

    useEffect(() => {
        if (!authState.isLoggedIn || !authState.token || authState.changePasswordNeeded) {
            return undefined;
        }

        let ignore = false;
        const refreshProfile = async () => {
            try {
                const profile = await queryClient.fetchQuery(privateProfileQuery(authState.username, authState.token));
                if (ignore) return;

                authStorage.saveLogin({
                    token: authState.token,
                    username: profile.username || authState.username,
                    usertype: profile.usertype || authState.usertype,
                    moderatorStatus: profile.moderatorStatus || authState.moderatorStatus,
                });
                setAuthState((current) => ({
                    ...current,
                    username: profile.username || current.username,
                    usertype: profile.usertype || current.usertype,
                    moderatorStatus: profile.moderatorStatus || current.moderatorStatus,
                }));
            } catch (error) {
                console.error('Failed to refresh auth profile:', error);
            }
        };

        refreshProfile();
        return () => {
            ignore = true;
        };
    }, [authState.isLoggedIn, authState.token, authState.changePasswordNeeded]);

    useEffect(() => {
        authStorage.clearLegacyPasswordChangeFlag();
        const storedState = getStoredAuthState();
        if (storedState.token) {
            if (storedState.username) {
                authStorage.setUsername(storedState.username);
            }
            setAuthState(storedState);
        }
    }, []);

    const login = async (username: string, password: string): Promise<LoginResult> => {
        try {
            const authData = await apiRequest<LoginResponse>('/v0/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ username, password }),
                fallbackMessage: 'Login failed. Please try again.',
                reasonMessages: loginReasonMessages,
            });

            authStorage.saveLogin(authData);
            setAuthState({
                isLoggedIn: true,
                token: authData.token,
                username: authData.username,
                usertype: authData.usertype,
                moderatorStatus: authData.moderatorStatus,
                changePasswordNeeded: authData.mustChangePassword,
            });
            return { success: true, mustChangePassword: authData.mustChangePassword };
        } catch (error) {
            console.error('Login error:', error);
            throw error;
        }
    };


    const logout = () => {
        authStorage.clear();
        // Cached balances, positions and profiles belong to the user who just left.
        queryClient.clear();
        setAuthState({
            isLoggedIn: false,
            token: null,
            username: null,
            usertype: null,
            moderatorStatus: null,
            changePasswordNeeded: null,
        });
    };

    return (
        <AuthContext.Provider value={{ ...authState, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
};

export { useAuth, AuthProvider, AuthContext };
