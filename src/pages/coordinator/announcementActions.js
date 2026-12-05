import { PUBLISH_STATUS } from '../../data/statusValues';
import { saveAnnouncementAndCount } from '../../api/announcements';

// Puts the server's copy of an announcement into the store (replaces it, or adds it at the top).
export function storeAnnouncement(updateCollection, saved) {
    updateCollection('announcements', (list) =>
        list.some((a) => a.id === saved.id) ? list.map((a) => (a.id === saved.id ? saved : a)) : [saved, ...list],
    );
}

// Publishes an announcement on the server. The server sends the notifications to everyone in its
// audience and writes the audit line, so every reader gets them on their own device.
// Returns how many people were notified. Throws if the server refuses (the caller shows the message).
export async function publishAnnouncement({ updateCollection }, announcement, _currentUser, isNew = false) {
    const { saved, notified } = await saveAnnouncementAndCount({ ...announcement, status: PUBLISH_STATUS.PUBLISHED }, isNew);
    storeAnnouncement(updateCollection, saved);
    return notified;
}
