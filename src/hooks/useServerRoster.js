import { useEffect } from 'react';
import { useData } from './useData';
import { fetchRoster } from '../api/roster';

// Loads the approved student list from the server into data.studentRoster, so the Import page,
// the Students page, the Home Page and Statistics show what the database holds.
// Used on the coordinator pages only (students and advisors cannot read the list).
// If the server cannot be reached, the demo list stays.
export function useServerRoster() {
    const { replaceCollection } = useData();
    useEffect(() => {
        let active = true;
        fetchRoster()
            .then((list) => active && replaceCollection('studentRoster', list))
            .catch((error) => console.error('Could not load the student list:', error.message));
        return () => {
            active = false;
        };
    }, [replaceCollection]);
}
