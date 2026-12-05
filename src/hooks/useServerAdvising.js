import { useEffect, useState } from 'react';
import { fetchAdvisors, fetchStudents, toLocalAdvisor, toLocalStudent } from '../api/advising';
import { useAuth } from './useAuth';
import { useData } from './useData';

// Loads the advisor profiles and advising records from the back end into data.advisors and data.students
// once someone is signed in (Member 2). Pages keep reading data.advisors and data.students as before.
// If the server cannot be reached, the demo data in the browser stays.
export function useServerAdvising() {
    const { currentUser } = useAuth();
    const { data, replaceCollection } = useData();
    const role = currentUser?.role;
    const users = data.users;
    const [state, setState] = useState({ loading: true, error: null });

    useEffect(() => {
        if (!role) return undefined;
        let active = true; // ignore the answer if the page closed before it arrived

        Promise.all([fetchAdvisors(), fetchStudents(role)])
            .then(([serverAdvisors, serverStudents]) => {
                if (!active) return;
                const advisors = serverAdvisors.map((a) => toLocalAdvisor(a, users));
                replaceCollection('advisors', advisors);
                replaceCollection('students', serverStudents.map((s) => toLocalStudent(s, users, advisors)));
                setState({ loading: false, error: null });
            })
            .catch((error) => {
                if (!active) return;
                console.error('Could not load advisors and students from the server:', error.message);
                setState({ loading: false, error });
            });

        return () => {
            active = false;
        };
    }, [role, users, replaceCollection]);

    return state;
}