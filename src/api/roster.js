import { api } from './client';

// The approved student list from the server (coordinator, admin, dean, chairperson).
// The API returns at most 500 rows per request, which covers the whole list.
export async function fetchRoster() {
    const { data } = await api.get('/roster?limit=500');
    return data;
}

// Saves the rows of a student-list import (POST /api/roster/import, Member 1's API).
// New emails are added, listed ones updated, and students missing from the file are flagged.
// Returns { added, updated, notInSheet }.
export async function importRoster(rows) {
    const { data } = await api.post('/roster/import', { rows });
    return data;
}
