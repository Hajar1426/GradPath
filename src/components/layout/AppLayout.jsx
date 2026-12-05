import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import ReadOnlyBanner from '../common/ReadOnlyBanner';
import { useData } from '../../hooks/useData';
import { useReadOnly } from '../../hooks/useReadOnly';
import { useSessionTimeout } from '../../hooks/useSessionTimeout';
import { useServerCollection } from '../../hooks/useServerCollection';

export default function AppLayout() {
    useSessionTimeout();
    const readOnly = useReadOnly();
    const { setReadOnly } = useData();

     // Collections that now come from the back end (server/)
    useServerCollection('announcements', '/announcements');
    useServerCollection('resources', '/resources');
    useServerCollection('offerings', '/offerings');
    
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