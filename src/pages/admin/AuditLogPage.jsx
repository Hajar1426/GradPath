import { useState } from 'react';
import PageHeader from '../../components/layout/PageHeader';
import SearchBar from '../../components/common/SearchBar';
import Select from '../../components/common/Select';
import DataTable from '../../components/common/DataTable';
import { useApiList } from '../../hooks/useApiList';
import { formatDateTime } from '../../utils/formatDate';
import { matchesSearch } from '../../utils/matchesSearch';
import { labelFor } from '../../utils/auditLabels';


export default function AuditLogPage() {
    // The audit events come from the database. The back end adds the account and actor names.
    const { items, loading, error } = useApiList('/audit-events?limit=200');
    const [query, setQuery] = useState('');
    const [action, setAction] = useState('all');

    const events = items.map((event) => ({
        id: event.id,
        at: event.createdAt,
        action: event.action,
        label: labelFor(event.action),
        detail: event.detail ?? '',
        userName: event.user ? event.user.name : 'Whole system',
        userEmail: event.user?.email ?? '',
        actorName: event.actor ? event.actor.name : 'The user',
    }));

    const actionOptions = [
        { value: 'all', label: 'All actions' },
        ...[...new Set(events.map((e) => e.action))].map((value) => ({ value, label: labelFor(value) })),
    ];

    const rows = events
        .filter((e) => action === 'all' || e.action === action)
        .filter((e) => matchesSearch(query, e.label, e.userName, e.userEmail, e.actorName));

    const columns = [
        { key: 'at', header: 'When', sortable: true, render: (e) => formatDateTime(e.at) },
        { key: 'label', header: 'Action', sortable: true },
        {
            key: 'userName',
            header: 'Account',
            sortable: true,
            render: (e) => (
                <>
                    {e.userName}
                    {e.userEmail && <span className="cell__sub">{e.userEmail}</span>}
                </>
            ),
        },
        {
            key: 'label',
            header: 'Action',
            sortable: true,
            render: (e) => (
                <>
                    {e.label}
                    {e.detail && <span className="cell__sub">{e.detail}</span>}
                </>
            ),
        },    ];

    return (
        <main className="page">
            <PageHeader title="Audit log" subtitle="A record of changes to user accounts, newest first." />

            {error && <p className="error" role="alert">Could not load the audit log: {error.message}</p>}

            <div className="filters">
                <SearchBar value={query} onChange={setQuery} placeholder="Search by account, person or action" label="Search audit log" />
                <Select label="Action" options={actionOptions} value={action} onChange={(e) => setAction(e.target.value)} />
            </div>

            <p className="hint" aria-live="polite">
                {loading ? 'Loading events…' : `Showing ${rows.length} of ${events.length} events`}
            </p>

            <DataTable
                caption="Audit log"
                columns={columns}
                rows={rows}
                pageSize={10}
                emptyTitle="No events to show"
                emptyMessage="Account changes will appear here once they happen."
            />
        </main>
    );
}