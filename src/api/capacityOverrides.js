import { api } from './client';

// Adds a line to the override history. The server sets "by" to the signed-in coordinator
// and writes the audit line. Returns the saved line.
export async function setOverride(advisorId, value, reason) {
    const { data } = await api.post('/capacity-overrides', { advisorId, action: 'set', value, reason });
    return data;
}

export async function removeOverride(advisorId) {
    const { data } = await api.post('/capacity-overrides', { advisorId, action: 'removed' });
    return data;
}
