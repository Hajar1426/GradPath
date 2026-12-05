import { useState } from 'react';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';
import SearchBar from '../../components/common/SearchBar';
import DataTable from '../../components/common/DataTable';
import StatusBadge from '../../components/common/StatusBadge';
import Alert from '../../components/common/Alert';
import AuthorizationDecisionDialog from '../../components/coordinator/AuthorizationDecisionDialog';
import { useData } from '../../hooks/useData';
import { useToast } from '../../hooks/useToast';
import { useReadOnly } from '../../hooks/useReadOnly';
import { AUTHORIZATION_STATUS } from '../../data/statusValues';
import { formatDateTime } from '../../utils/formatDate';
import { matchesSearch } from '../../utils/matchesSearch';
import { nameOfUser } from '../../utils/coordinatorHelpers';
import { decideRequest } from '../../api/courseAuthorizations';

// Authorization requests tab of the Courses & Schedule page.
export default function RequestsPanel() {
    const { data, updateCollection } = useData();
    const { showToast } = useToast();
    const readOnly = useReadOnly();
    const [tab, setTab] = useState('pending');
    const [query, setQuery] = useState('');
    const [deciding, setDeciding] = useState(null); // { request, decision }

    // Requests from the server carry the student's name; demo requests only have the user id.
    const all = (data.courseAuthorizations ?? []).map((r) => ({ ...r, studentName: r.studentName ?? nameOfUser(data, r.studentId) }));
    const pending = all.filter((r) => r.status === AUTHORIZATION_STATUS.PENDING);
    const decided = all.filter((r) => r.status !== AUTHORIZATION_STATUS.PENDING);
    const rows = (tab === 'pending' ? pending : decided).filter((r) => matchesSearch(query, r.studentName, r.courseCode, r.term));

    async function decide(note) {
        const { request, decision } = deciding;
        const approved = decision === AUTHORIZATION_STATUS.APPROVED;
        setDeciding(null);
        try {
            // The server saves the decision, notifies the student and writes the audit line.
            const saved = await decideRequest(request.id, decision, note);
            updateCollection('courseAuthorizations', (list) => list.map((r) => (r.id === saved.id ? saved : r)));
            showToast(approved ? `Approved. ${request.studentName} was notified.` : `Rejected. ${request.studentName} was notified.`);
        } catch (error) {
            showToast(`Could not save the decision: ${error.message}`, 'error');
        }
    }

    const columns = [
        {
            key: 'studentName',
            header: 'Student',
            sortable: true,
            render: (r) => (
                <>
                    {r.studentName}
                    <span className="cell__sub">Requested {formatDateTime(r.requestedAt)}</span>
                </>
            ),
        },
        {
            key: 'courseCode',
            header: 'Course',
            sortable: true,
            render: (r) => (
                <>
                    {r.courseCode}
                    <span className="cell__sub">Term {r.term}</span>
                </>
            ),
        },
        { key: 'reason', header: 'Reason', render: (r) => <span className="cell__clamp">{r.reason}</span> },
        { key: 'status', header: 'Status', sortable: true, render: (r) => <StatusBadge status={r.status} /> },
    ];
    if (tab === 'decided') {
        columns.push({
            key: 'decidedAt',
            header: 'Decision',
            sortable: true,
            render: (r) => (
                <>
                    {formatDateTime(r.decidedAt)}
                    <span className="cell__sub">{r.note || 'No note'}</span>
                </>
            ),
        });
    }
    if (tab === 'pending' && !readOnly) {
        columns.push({
            key: 'actions',
            header: 'Actions',
            render: (r) => (
                <div className="table__actions">
                    <Button onClick={() => setDeciding({ request: r, decision: AUTHORIZATION_STATUS.APPROVED })} aria-label={`Approve ${r.courseCode} for ${r.studentName}`}>
                        Approve
                    </Button>
                    <Button variant="ghost" onClick={() => setDeciding({ request: r, decision: AUTHORIZATION_STATUS.REJECTED })} aria-label={`Reject ${r.courseCode} for ${r.studentName}`}>
                        Reject
                    </Button>
                </div>
            ),
        });
    }

    return (
        <>
            <Alert variant="info">
                A decision only records approval or rejection. It never registers the student or changes a seat. After an
                approval, the student continues in the university portal to register.
            </Alert>
            <div className="filters" style={{ marginTop: 0 }}>
                <SearchBar value={query} onChange={setQuery} placeholder="Search student, course or term" label="Search requests" />
                <Select
                    label="Show"
                    value={tab}
                    onChange={(e) => setTab(e.target.value)}
                    options={[
                        { value: 'pending', label: `Pending (${pending.length})` },
                        { value: 'decided', label: `Decided (${decided.length})` },
                    ]}
                />
            </div>
            <DataTable
                key={tab}
                caption={tab === 'pending' ? 'Pending requests' : 'Decided requests'}
                columns={columns}
                rows={rows}
                emptyTitle={tab === 'pending' ? 'No pending requests' : 'No decisions yet'}
                emptyMessage={tab === 'pending' ? 'New requests from students will appear here.' : 'Approved and rejected requests will appear here.'}
            />
            {deciding && !readOnly && (
                <AuthorizationDecisionDialog
                    key={deciding.request.id + deciding.decision}
                    request={deciding.request}
                    decision={deciding.decision}
                    studentName={deciding.request.studentName}
                    onConfirm={decide}
                    onClose={() => setDeciding(null)}
                />
            )}
        </>
    );
}
