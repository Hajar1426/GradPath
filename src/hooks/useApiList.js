import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client';

// Loads a list from the back end into the page's own state (not into the shared data store).
//   const { items, total, loading, error, reload } = useApiList('/users?limit=200');
// Call reload() after a change so the page shows what the database now holds.
export function useApiList(path) {
    const [state, setState] = useState({ items: [], total: 0, loading: true, error: null });

    const reload = useCallback(() => {
        return api
            .get(path)
            .then((body) => setState({ items: body.data, total: body.total ?? body.data.length, loading: false, error: null }))
            .catch((error) => setState((prev) => ({ ...prev, loading: false, error })));
    }, [path]);

    useEffect(() => {
        reload();
    }, [reload]);

    return { ...state, reload };
}
