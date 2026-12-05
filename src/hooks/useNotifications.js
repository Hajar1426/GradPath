import { useCallback, useEffect, useMemo, useState } from 'react';
import { useData } from './useData';
import { useAuth } from './useAuth';
import { api } from '../api/client';

// Every copy of this hook (Sidebar badge, Notifications page) listens for this event,
// so reading a notification in one place updates the count everywhere.
const CHANGED = 'gradpath:notifications-changed';

// Notifications come from two places:
//   1. the database (GET /api/notifications) - account events, password changes, etc.
//   2. the browser's local store - written by other pages (plans, reports, announcements)
//      that have not been moved to the API yet.
// Both lists are merged and shown newest first.
export function useNotifications() {
    const { data, updateCollection } = useData();
    const { currentUser } = useAuth();
    const userId = currentUser?.id;
    const [remote, setRemote] = useState([]);

    const load = useCallback(() => {
        if (!userId) return Promise.resolve();
        return api
            .get('/notifications')
            .then((body) => setRemote(body.data.map((n) => ({ ...n, at: n.createdAt, remote: true }))))
            .catch(() => {}); // keep showing what we have if the server is not reachable
    }, [userId]);

    useEffect(() => {
        load();
        window.addEventListener(CHANGED, load);
        return () => window.removeEventListener(CHANGED, load);
    }, [load]);

    const local = useMemo(
        () => (data.notifications ?? []).filter((n) => n.userId === userId),
        [data.notifications, userId],
    );

    const notifications = useMemo(
        () => [...remote, ...local].sort((a, b) => new Date(b.at) - new Date(a.at)),
        [remote, local],
    );
    const unreadCount = notifications.filter((n) => !n.read).length;

    const markRead = useCallback(
        (id) => {
            const isRemote = remote.some((n) => n.id === id);
            if (isRemote) {
                setRemote((list) => list.map((n) => (n.id === id ? { ...n, read: true } : n)));
                api.patch(`/notifications/${id}/read`).finally(() => window.dispatchEvent(new Event(CHANGED)));
            } else {
                updateCollection('notifications', (list) =>
                    list.map((n) => (n.id === id ? { ...n, read: true } : n)),
                );
            }
        },
        [remote, updateCollection],
    );

    const markAllRead = useCallback(() => {
        setRemote((list) => list.map((n) => ({ ...n, read: true })));
        api.post('/notifications/read-all').finally(() => window.dispatchEvent(new Event(CHANGED)));
        updateCollection('notifications', (list) =>
            list.map((n) => (n.userId === userId ? { ...n, read: true } : n)),
        );
    }, [updateCollection, userId]);

    return { notifications, unreadCount, markRead, markAllRead };
}
