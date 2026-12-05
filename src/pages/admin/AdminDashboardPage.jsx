import { Link } from 'react-router-dom';
import PageHeader from '../../components/layout/PageHeader';
import { useAuth } from '../../hooks/useAuth';
import { useApiList } from '../../hooks/useApiList';
import { ACCOUNT_STATUS } from '../../data/statusValues';
import { formatDateTime } from '../../utils/formatDate';
import { labelFor } from '../../utils/auditLabels';

export default function AdminDashboardPage() {
    const { currentUser } = useAuth();
    // Everything on this page comes from the database through the back end.
    const { items: users } = useApiList('/users?limit=200');
    const { total: rosterTotal } = useApiList('/roster?limit=1');
    const { total: rosterWithAccount } = useApiList('/roster?hasAccount=true&limit=1');
    const { items: recent } = useApiList('/audit-events?limit=5');

    const count = (status) => users.filter((u) => u.status === status).length;
    const pending = count(ACCOUNT_STATUS.PENDING);

    const stats = [
        { label: 'All users', value: users.length, to: '/admin/users' },
        { label: 'Active', value: count(ACCOUNT_STATUS.ACTIVE), to: '/admin/users?status=active' },
        { label: 'Pending activation', value: pending, to: '/admin/users?status=pending' },
        { label: 'Disabled', value: count(ACCOUNT_STATUS.DISABLED), to: '/admin/users?status=disabled' },
    ];

    return (
        <main className="page">
            <PageHeader title="Admin dashboard" subtitle={`Welcome, ${currentUser.name}. Here is what needs your attention.`} />

            <div className="quick-actions">
                <Link className="btn" to="/admin/users/new">Add user</Link>
                <Link className="btn btn--ghost" to="/admin/users?status=pending">Pending accounts ({pending})</Link>
            </div>

            <div className="stat-grid">
                {stats.map((stat) => (
                    <Link key={stat.label} className="stat-card" to={stat.to}>
                        <span className="stat-card__value">{stat.value}</span>
                        <span className="stat-card__label">{stat.label}</span>
                    </Link>
                ))}
            </div>

            <p className="hint">
                Approved students with an account: {rosterWithAccount} of {rosterTotal}
            </p>

            <h2 className="section-title">Recent activity</h2>
            {recent.length === 0 ? (
                <p className="hint">No activity yet. Account changes will appear here.</p>
            ) : (
                <ul className="activity-list">
                    {recent.map((event) => (
                        <li key={event.id}>
                            <strong>{labelFor(event.action)}</strong>
                            {event.detail ? `: ${event.detail}` : ''}
                            <span className="cell__sub">
                                {event.user ? event.user.name : 'Whole system'} · Done by{' '}
                                {event.actor ? event.actor.name : 'the user'} · {formatDateTime(event.createdAt)}
                            </span>
                        </li>
                    ))}
                </ul>
            )}
            <p className="hint">
                <Link to="/admin/audit">See the full audit log</Link>
            </p>
        </main>
    );
}