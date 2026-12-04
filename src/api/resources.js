import { api } from './client';

// Only the fields the server accepts. id and the dates are set by the server.
const fields = (r) => ({
    title: r.title,
    type: r.type,
    course: r.course,
    url: r.url,
    fileName: r.fileName,
    description: r.description,
    status: r.status,
});

// Uploads a file to the server. Returns { url, fileName } to put on the resource.
export async function uploadResourceFile(file) {
    const { data } = await api.upload('/resources/upload', file);
    return data;
}

// Creates the resource when it is new, otherwise updates it. Returns the saved copy.
export async function saveResource(resource, isNew) {
    const { data } = isNew
        ? await api.post('/resources', fields(resource))
        : await api.patch(`/resources/${resource.id}`, fields(resource));
    return data;
}

export async function setResourceStatus(id, status) {
    const { data } = await api.patch(`/resources/${id}`, { status });
    return data;
}

export async function deleteResource(id) {
    await api.delete(`/resources/${id}`);
}