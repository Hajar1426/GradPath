import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import ReadOnlyBanner from '../common/ReadOnlyBanner';
import { useData } from '../../hooks/useData';
import { useReadOnly } from '../../hooks/useReadOnly';
import { useSessionTimeout } from '../../hooks/useSessionTimeout';
import { useServerCollection } from '../../hooks/useServerCollection';
import { useServerAdvising } from '../../hooks/useServerAdvising';
import { advisorsWithOverrides } from '../../utils/overrides';

export default function AppLayout() {
    useSessionTimeout();
    const readOnly = useReadOnly();
    const { data, setReadOnly, replaceCollection } = useData();

     // Collections that now come from the back end (server/)
    useServerCollection('announcements', '/announcements');
    useServerCollection('resources', '/resources');
    useServerCollection('offerings', '/offerings');
    useServerCollection('capacityOverrides', '/capacity-overrides');
    useServerAdvising(); // advisors and students (Member 2)

    // An advisor's override comes from the latest line of the server's history,
    // so the capacity page, the reports and the student directory all show the same thing.
    useEffect(() => {
        const next = advisorsWithOverrides(data.advisors ?? [], data.capacityOverrides ?? []);
        if (next) replaceCollection('advisors', next);
    }, [data.advisors, data.capacityOverrides, replaceCollection]);
    
    useEffect(() => {
        setReadOnly(readOnly);
        return () => setReadOnly(false);
    }, [readOnly, setReadOnly]);

    return (
        <div className="app-shell">
            <Sidebar />
            <div className="app-main">
                {readOnly && <ReadOnlyBanner />}
                <Outlet />
            </div>
        </div>
    );
}