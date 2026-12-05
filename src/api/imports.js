import { api } from './client';

// Saves one line of the import history. The server sets "by" to the signed-in coordinator.
// Returns the saved line.
export async function saveImportRecord({ fileName, kind, summary, notInSheet, issues }) {
    const { data } = await api.post('/imports', { fileName, kind, summary, notInSheet, issues });
    return data;
}
