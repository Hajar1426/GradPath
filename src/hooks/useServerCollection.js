import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { useData } from './useData';

// Loads one collection from the back end into the data store when the app opens.
// Pages keep reading data.<name> as before; they now see the server's copy.
//   useServerCollection('announcements', '/announcements');
export function useServerCollection(name, path) {
    const { replaceCollection } = useData();
    const [state, setState] = useState({ loading: true, error: null });

    useEffect(() => {
        let active = true; // ignore the answer if the page closed before it arrived
        api.get(path)
            .then(({ data }) => {
                if (!active) return;
                replaceCollection(name, data);
                setState({ loading: false, error: null });
            })
            .catch((error) => {
                if (!active) return;
                console.error(`Could not load ${name} from the server:`, error.message);
                setState({ loading: false, error });
            });
        return () => {
            active = false;
        };
    }, [name, path, replaceCollection]);

    return state;
}