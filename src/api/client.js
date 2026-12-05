// Small helper every page uses to call the back end.
// It returns `data` from { data } on success and throws an Error with the server's message on failure.
//
//   import { api } from '../../api/client';
//   const { data } = await api.get('/announcements?status=published');
//   await api.post('/announcements', { title, body, audience });

// The sign-in token is kept in the browser and sent with every request.
const TOKEN_KEY = 'gradpath-token';
export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

async function request(method, path, body) {
    const isForm = body instanceof FormData; // a file upload: the browser sets the headers itself
    const res = await fetch(`/api${path}`, {
        method,
        headers: {
            ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}),
            ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
        },
        body: body && !isForm ? JSON.stringify(body) : body,
    });

    if (res.status === 204) return { data: null };

    const json = await res.json().catch(() => ({}));
    if (res.status === 401 && getToken() && path !== '/auth/login') {
        // The token expired or the account was disabled: tell the app to sign the user out.
        clearToken();
        window.dispatchEvent(new Event('gradpath:signed-out'));
    }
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
        // Sends one file as multipart/form-data in the field "file"
    upload: (path, file) => {
        const form = new FormData();
        form.append('file', file);
        return request('POST', path, form);
    },
};
