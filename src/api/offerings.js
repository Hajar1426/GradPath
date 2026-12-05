import { api } from './client';

// Only the fields the server accepts. id, publishedAt and the dates are set by the server.
const fields = (o) => ({
    courseCode: o.courseCode,
    title: o.title,
    area: o.area,
    term: o.term,
    section: o.section,
    instructor: o.instructor,
    days: o.days,
    time: o.time,
    seats: o.seats,
    status: o.status,
});

// Creates the offering when it is new, otherwise updates it. Returns the saved copy.
export async function saveOffering(offering, isNew) {
    const { data } = isNew
        ? await api.post('/offerings', fields(offering))
        : await api.patch(`/offerings/${offering.id}`, fields(offering));
    return data;
}

// Publish, archive, or restore as draft.
export async function setOfferingStatus(id, status) {
    const { data } = await api.patch(`/offerings/${id}`, { status });
    return data;
}

// Saves the rows of an Excel import in one request. Returns { added, updated }.
export async function importOfferings(rows) {
    const { data } = await api.post('/offerings/import', { rows });
    return data;
}

// The whole list again, to show what the database holds after an import.
export async function fetchOfferings() {
    const { data } = await api.get('/offerings');
    return data;
}
