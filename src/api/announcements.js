import { api } from './client';

// Only the fields the server accepts. id, createdAt and publishedAt are set by the server.
const fields = (a) => ({ title: a.title, body: a.body, category: a.category, audience: a.audience, status: a.status });

// Creates the announcement when it has no server id yet, otherwise updates it.
// Returns the saved copy and how many people the server notified (only on the first publish).
export async function saveAnnouncementAndCount(announcement, isNew) {
    const body = isNew
        ? await api.post('/announcements', fields(announcement))
        : await api.patch(`/announcements/${announcement.id}`, fields(announcement));
    return { saved: body.data, notified: body.notified ?? 0 };
}

// Same as above, returning only the saved copy.
export async function saveAnnouncement(announcement, isNew) {
    return (await saveAnnouncementAndCount(announcement, isNew)).saved;
}

export async function setAnnouncementStatus(id, status) {
    const { data } = await api.patch(`/announcements/${id}`, { status });
    return data;
}