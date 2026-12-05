import { useApiList } from './useApiList';
import { useData } from './useData';

// Every student's degree plan from the server (GET /api/degree-plans, staff only), for the
// coordinator's "Needs attention" checks. Kept in the page, not in the shared store, because
// other pages read data.degreePlans in the demo format.
// While loading, or if the server cannot be reached, the demo plans in the browser are used.
export function useDegreePlans() {
    const { data } = useData();
    const { items, loading, error } = useApiList('/degree-plans');
    return loading || error ? data.degreePlans ?? [] : items;
}
