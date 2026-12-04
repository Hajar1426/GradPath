// Small helper every page uses to call the back end.
// It returns `data` from { data } on success and throws an Error with the server's message on failure.
//
//   import { api } from '../../api/client';
//   const { data } = await api.get('/announcements?status=published');
//   await api.post('/announcements', { title, body, audience });

async function request(method, path, body) {
    const res = await fetch(`/api${path}`, {
        method,
        headers: body ? { 'Content-Type': 'application/json' } : undefined,
        body: body ? JSON.stringify(body) : undefined,
    });

    if (res.status === 204) return { data: null };

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
        const error = new Error(json.error?.message ?? `Request failed (${res.status})`);
        error.status = res.status;
        error.details = json.error?.details ?? [];
        throw error;
    }
    return json;
}

export const api = {
    get: (path) => request('GET', path),
    post: (path, body) => request('POST', path, body),
    patch: (path, body) => request('PATCH', path, body),
    delete: (path) => request('DELETE', path),
};
