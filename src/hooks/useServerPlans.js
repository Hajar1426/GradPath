import { useEffect, useState } from 'react';
import { fetchPlans, withLocalUser } from '../api/degreePlans';
import { useData } from './useData';

// Loads every degree plan from the back end into data.degreePlans (advisor and coordinator pages).
// Pages keep reading data.degreePlans as before.
export function useServerPlans() {
    const { data, replaceCollection } = useData();
    const users = data.users;
    const [state, setState] = useState({ loading: true, error: null });

    useEffect(() => {
        let active = true; // ignore the answer if the page closed before it arrived
        fetchPlans()
            .then((plans) => {
                if (!active) return;
                replaceCollection('degreePlans', plans.map((plan) => withLocalUser(plan, users)));
                setState({ loading: false, error: null });
            })
            .catch((error) => {
                if (!active) return;
                console.error('Could not load degree plans from the server:', error.message);
                setState({ loading: false, error });
            });
        return () => {
            active = false;
        };
    }, [replaceCollection, users]);

    return state;
}
