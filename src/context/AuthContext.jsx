import { useState, useCallback, useEffect, useMemo } from 'react';
import { AuthContext } from './contexts';
import { useData } from '../hooks/useData';
import { api, getToken, setToken, clearToken } from '../api/client';
import { loadJSON, saveJSON, removeKey } from '../utils/storage';

const SESSION_KEY = 'session';

export function AuthProvider({ children }) {
    const { data, updateCollection, replaceCollection } = useData();
    // A saved session only counts if the browser also has a token from the back end.
    const [userId, setUserId] = useState(() => (getToken() ? loadJSON(SESSION_KEY, null) : null));

    const currentUser = useMemo(
        () => data.users.find((u) => u.id === userId) ?? null,
        [data.users, userId],
    );

    // Sign in through the back end. The server checks the password and sends back a token.
    const signIn = useCallback(
        async (email, password) => {
            try {
                const { data: result } = await api.post('/auth/login', { email: email.trim(), password });
                setToken(result.token);
                const server = result.user;

                // Pages that are not connected to the back end yet still read data.users, so keep a local
                // copy of the account. Demo accounts keep their old local id, so their other data still matches.
                const local = data.users.find((u) => u.email.toLowerCase() === server.email.toLowerCase());
                const user = {
                    ...local,
                    id: local?.id ?? server.id,
                    name: server.name,
                    email: server.email,
                    role: server.role,
                    status: server.status,
                    preferences: server.preferences ?? local?.preferences,
                };
                delete user.password; // the back end owns passwords now
                updateCollection('users', (list) =>
                    list.some((u) => u.id === user.id) ? list.map((u) => (u.id === user.id ? user : u)) : [...list, user],
                );
                setUserId(user.id);
                saveJSON(SESSION_KEY, user.id);
                return { ok: true, user };
            } catch (error) {
                if (error.status === 401) return { ok: false, error: 'invalid' };
                if (error.status === 403) {
                    return { ok: false, error: /disabled/i.test(error.message) ? 'disabled' : 'pending' };
                }
                return { ok: false, error: 'network' };
            }
        },
        [data.users, updateCollection],
    );

    const clearSession = useCallback(() => {
        clearToken();
        setUserId(null);
        removeKey(SESSION_KEY);
    }, []);

    const signOut = useCallback(() => {
        // Tell the back end first (it writes the audit line), then forget the token.
        api.post('/auth/logout').catch(() => {}).finally(clearSession);
    }, [clearSession]);

    // The back end said the token is no longer valid (expired, or the account was disabled).
    useEffect(() => {
        window.addEventListener('gradpath:signed-out', clearSession);
        return () => window.removeEventListener('gradpath:signed-out', clearSession);
    }, [clearSession]);

    // Load the security settings (session timeout) from the back end once someone is signed in.
    useEffect(() => {
        if (!userId) return;
        api.get('/settings/security')
            .then(({ data: security }) => replaceCollection('settings', [{ id: 'security', ...security }]))
            .catch(() => {});
    }, [userId, replaceCollection]);

    const value = useMemo(
        () => ({ currentUser, isAuthenticated: !!currentUser, signIn, signOut }),
        [currentUser, signIn, signOut],
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
