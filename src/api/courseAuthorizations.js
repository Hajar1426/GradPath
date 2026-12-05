import { api } from './client';

// The server sends studentId as { id, name, email }. The pages use studentId as an id,
// so keep the id there and put the name and email next to it.
export function toRequest(item) {
    const student = item.studentId && typeof item.studentId === 'object' ? item.studentId : null;
    return { ...item, studentId: student?.id ?? item.studentId, studentName: student?.name, studentEmail: student?.email };
}

// Every request (coordinator, dean and chairperson), newest first.
export async function fetchRequests() {
    const { data } = await api.get('/course-authorizations');
    return data.map(toRequest);
}

// Approve or reject a pending request. The server notifies the student and writes the audit line.
export async function decideRequest(id, decision, note) {
    const { data } = await api.patch(`/course-authorizations/${id}/decision`, { decision, note });
    return toRequest(data);
}
