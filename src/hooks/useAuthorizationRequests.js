import { useEffect } from 'react';
import { useData } from './useData';
import { fetchRequests } from '../api/courseAuthorizations';

// Loads the course authorization requests from the server into data.courseAuthorizations,
// so the Requests tab, the Pending card and the exception report all use the server's copy.
// Used on the coordinator pages only (students and advisors cannot read this list).
// If the server cannot be reached, the demo requests stay.
export function useAuthorizationRequests() {
    const { replaceCollection } = useData();
    useEffect(() => {
        let active = true;
        fetchRequests()
            .then((list) => active && replaceCollection('courseAuthorizations', list))
            .catch((error) => console.error('Could not load authorization requests:', error.message));
        return () => {
            active = false;
        };
    }, [replaceCollection]);
}
