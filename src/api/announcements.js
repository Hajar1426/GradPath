import { api } from './client';

// Only the fields the server accepts. id, createdAt and publishedAt are set by the server.
const fields = (a) => ({ title: a.title, body: a.body, category: a.category, audience: a.audience, status: a.status });

// Creates the announcement when it has no server id yet, otherwise updates it. Returns the saved copy.
export async function saveAnnouncement(announcement, isNew) {
    const { data } = isNew
        ? await api.post('/announcements', fields(announcement))
        : await api.patch(`/announcements/${announcement.id}`, fields(announcement));
    return data;
}

export async function setAnnouncementStatus(id, status) {
    const { data } = await api.patch(`/announcements/${id}`, { status });
    return data;
}