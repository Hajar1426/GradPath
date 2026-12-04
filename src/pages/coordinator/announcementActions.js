import { ACCOUNT_STATUS, PUBLISH_STATUS } from '../../data/statusValues';
import { audienceRole } from '../../utils/coordinatorHelpers';
import { saveAnnouncement } from '../../api/announcements';

// Puts the server's copy of an announcement into the store (replaces it, or adds it at the top).
export function storeAnnouncement(updateCollection, saved) {
    updateCollection('announcements', (list) =>
        list.some((a) => a.id === saved.id) ? list.map((a) => (a.id === saved.id ? saved : a)) : [saved, ...list],
    );
}

// Publishes an announcement on the server, then notifies everyone in its audience.
// Returns how many people were notified. Throws if the server refuses (the caller shows the message).
export async function publishAnnouncement({ data, updateCollection, addNotification, addAuditEvent }, announcement, currentUser, isNew = false) {
    const record = await saveAnnouncement({ ...announcement, status: PUBLISH_STATUS.PUBLISHED }, isNew);
    storeAnnouncement(updateCollection, record);

    // Notifications are still kept in the browser until Member 1 moves them to the server.
    const readers = (data.users ?? []).filter(
        (u) => u.status === ACCOUNT_STATUS.ACTIVE && u.id !== currentUser.id && record.audience.includes(audienceRole(u.role)),
    );
    readers.forEach((u) =>
        addNotification({ userId: u.id, title: `New announcement: ${record.title}`, body: record.body.slice(0, 140), link: '/announcements' }),
    );
    addAuditEvent({ userId: null, actorId: currentUser.id, action: 'announcement_published', detail: record.title });
    return readers.length;
}