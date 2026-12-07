import { useState } from 'react';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import EmptyState from '../../components/common/EmptyState';
import DataTable from '../../components/common/DataTable';
import SearchBar from '../../components/common/SearchBar';
import Select from '../../components/common/Select';
import ConfirmationDialog from '../../components/common/ConfirmationDialog';
import AvailabilityBadge from '../../components/coordinator/AvailabilityBadge';
import AvailabilityOverrideDialog from '../../components/coordinator/AvailabilityOverrideDialog';
import EditAdvisorCapacityDialog from '../../components/coordinator/EditAdvisorCapacityDialog';
import { MailIcon, PeopleIcon, PersonIcon, PinIcon } from '../../components/coordinator/Icons';
import { useData } from '../../hooks/useData';
import { useToast } from '../../hooks/useToast';
import { useReadOnly } from '../../hooks/useReadOnly';
import { AVAILABILITY } from '../../data/statusValues';
import {
    AVAILABILITY_LABEL,
    capacityOf,
    computeAutoAvailability,
    computeAvailability,
    countAssigned,
} from '../../utils/computeAvailability';
import { matchesSearch } from '../../utils/matchesSearch';
import { formatDateTime } from '../../utils/formatDate';
import { overrideTime } from '../../utils/overrides';
import { removeOverride as removeOverrideOnServer, setOverride } from '../../api/capacityOverrides';
import { saveAdvisorCapacity } from '../../api/advising';

const FILTER_OPTIONS = [
    { value: 'all', label: 'All advisors' },
    ...Object.values(AVAILABILITY).map((value) => ({ value, label: AVAILABILITY_LABEL[value] })),
];
const TONE = { available: 'success', limited: 'warning', unavailable: 'danger' };

export default function AdvisorCapacityPage() {
    const { data, updateCollection, addNotification } = useData();
    const { showToast } = useToast();
    const readOnly = useReadOnly();
    const [query, setQuery] = useState('');
    const [filter, setFilter] = useState('all');
    const [openId, setOpenId] = useState(null);
    const [editing, setEditing] = useState(null);
    const [removing, setRemoving] = useState(null);
    const [editingCapacity, setEditingCapacity] = useState(null);
    const advisors = data.advisors ?? [];
    const students = data.students ?? [];
    const history = data.capacityOverrides ?? [];

    const all = advisors.map((a) => {
    const count = countAssigned(students, a.id);
    const capacity = capacityOf(a);
    return { ...a, count, capacity, auto: computeAutoAvailability(count, capacity), effective: computeAvailability(a, count) };
});
    const rows = all
        .filter((a) => filter === 'all' || a.effective === filter)
        .filter((a) => matchesSearch(query, a.name, a.department, a.email, (a.researchAreas ?? []).join(' ')));
    const open = all.find((a) => a.id === openId);

    function notifyAdvisor(advisor, body) {
        if (advisor.userId) addNotification({ userId: advisor.userId, title: 'Your availability was updated', body, link: '/advisor/profile' });
    }

    // Adds the server's copy of a history line. AppLayout then updates the advisor's override.
    function storeLine(line) {
        updateCollection('capacityOverrides', (list) => [line, ...list]);
    }

    async function saveOverride({ value, reason }) {
        const advisor = editing;
        try {
            storeLine(await setOverride(advisor.id, value, reason)); // the server writes the audit line
            notifyAdvisor(advisor, `The coordinator set your availability to ${AVAILABILITY_LABEL[value]}. Reason: ${reason}`);
            showToast(`${advisor.name} is now shown as ${AVAILABILITY_LABEL[value]}.`);
            setEditing(null);
        } catch (error) {
            showToast(`Could not save the override: ${error.message}`, 'error');
        }
    }

    async function removeOverride() {
        const advisor = removing;
        setRemoving(null);
        try {
            storeLine(await removeOverrideOnServer(advisor.id));
            notifyAdvisor(advisor, `The coordinator removed the availability override. You are now shown as ${AVAILABILITY_LABEL[advisor.auto]}.`);
            showToast(`Override removed. ${advisor.name} is back to automatic availability.`);
        } catch (error) {
            showToast(`Could not remove the override: ${error.message}`, 'error');
        }
    }
    // Saved in the database through PATCH /api/advisors/:id. The server checks the number again,
    // writes the audit line and notifies the advisor.
    async function saveCapacity({ capacity }) {
        const advisor = editingCapacity;
        if (!advisor.serverId) {
            showToast('This advisor is not loaded from the server yet. Reload the page and try again.', 'error');
            return;
        }
        try {
            const saved = await saveAdvisorCapacity(advisor.serverId, capacity);
            updateCollection('advisors', (list) => list.map((a) => (a.id === advisor.id ? { ...a, capacity: saved.capacity } : a)));
            showToast(`${advisor.name} now has ${saved.capacity} advisee slots.`);
            setEditingCapacity(null);
        } catch (error) {
            showToast(`Could not save the slots: ${error.message}`, 'error');
        }
    }

    const advisorName = (id) => advisors.find((a) => a.id === id)?.name ?? id;
    const historyColumns = [
        { key: 'at', header: 'When', sortable: true, sortValue: (h) => overrideTime(h), render: (h) => formatDateTime(overrideTime(h)) },
        { key: 'advisorId', header: 'Advisor', sortable: true, sortValue: (h) => advisorName(h.advisorId), render: (h) => advisorName(h.advisorId) },
        { key: 'value', header: 'Change', render: (h) => (h.action === 'removed' ? 'Override removed' : <AvailabilityBadge value={h.value} />) },
        { key: 'reason', header: 'Reason' },
        // Demo lines keep a user id; lines from the server keep the coordinator's name.
        { key: 'by', header: 'By', render: (h) => (data.users ?? []).find((u) => u.id === h.by)?.name ?? h.by ?? '—' },
    ];
    const openHistory = open ? history.filter((h) => h.advisorId === open.id) : [];

    return (
        <main className="page page--plain">
            <div className="panel">
                <PageHeader
                    title="CCM Faculty"
                    subtitle={`Students see an advisor as Available, Limited when 75% of the slots are used, or Unavailable when every slot is used.`}
                />
                <div className="filters">
                    <SearchBar value={query} onChange={setQuery} placeholder="Search by name, department or research area" label="Search advisors" />
                    <Select label="Students see" options={FILTER_OPTIONS} value={filter} onChange={(e) => setFilter(e.target.value)} />
                </div>
            </div>

            {rows.length === 0 ? (
                <div className="panel">
                    <EmptyState
                        title={advisors.length ? 'No advisors match' : 'No advisor profiles yet'}
                        message={advisors.length ? 'Try a different search or filter.' : 'Advisors appear here once their profiles exist.'}
                    />
                </div>
            ) : (
                <ul className="faculty-grid">
                    {rows.map((a) => (
                        <li key={a.id} className="faculty-card">
                            <div className="faculty-card__photo">
                                <PersonIcon />
                            </div>
                            <h2 className="faculty-card__name">{a.name}</h2>
                            <p className="faculty-card__line"><PinIcon /> {a.office ?? 'Office not set'}</p>
                            <p className="faculty-card__line">
                                <MailIcon /> <a href={`mailto:${a.email}`}>{a.email}</a>
                            </p>
                            <p className="faculty-card__line">
                                <PeopleIcon /> <strong>Advisee slots:</strong>
                                <span className={`slot-pill slot-pill--${TONE[a.effective]}`}>
                                    {a.count}/{a.capacity}
                                </span>
                            </p>
                            <p className="faculty-card__status">
                                {AVAILABILITY_LABEL[a.effective]}
                                {a.coordinatorOverride ? ' · set by coordinator' : ''}
                            </p>
                                 
                            <div className="table__actions">
                                <Button className="btn--small" onClick={() => setOpenId(a.id)} aria-label={`Read more about ${a.name}`}>
                                    Read More
                                </Button>
                                {!readOnly && (
                                    <Button variant="ghost" className="btn--small" onClick={() => setEditingCapacity(a)} aria-label={`Edit advisee slots for ${a.name}`}>
                                        Edit slots
                                    </Button>
                                )}
                            </div>
                        </li>
                
                    ))}
                </ul>
            )}

            <section className="panel" aria-labelledby="history-title">
                <h2 className="panel__title" id="history-title">Override history</h2>
                <p className="hint" style={{ marginTop: 0 }}>Every override and removal is kept here.</p>
                <DataTable caption="Override history" columns={historyColumns} rows={history} pageSize={5} emptyTitle="No overrides yet" />
            </section>

            <Modal
                open={Boolean(open)}
                title={open?.name ?? ''}
                onClose={() => setOpenId(null)}
                footer={
                    !readOnly && open ? (
                        <>
                            {open.coordinatorOverride && (
                                <Button variant="ghost" onClick={() => { setRemoving(open); setOpenId(null); }}>
                                    Remove override
                                </Button>
                            )}
                            <Button onClick={() => { setEditing(open); setOpenId(null); }} data-autofocus>
                                {open.coordinatorOverride ? 'Change override' : 'Override availability'}
                            </Button>
                        </>
                    ) : (
                        <Button variant="ghost" onClick={() => setOpenId(null)} data-autofocus>Close</Button>
                    )
                }
            >
                {open && (
                    <>
                        <dl className="detail-list detail-list--tight">
                            <dt>Department</dt><dd>{open.department}</dd>
                            <dt>Office</dt><dd>{open.office ?? 'Not set'}</dd>
                            <dt>Email</dt><dd><a href={`mailto:${open.email}`}>{open.email}</a></dd>
                            <dt>Research areas</dt><dd>{(open.researchAreas ?? []).join(', ') || 'Not set'}</dd>
                            <dt>Advisees</dt><dd>{open.count} of {open.capacity} slots</dd>
                            <dt>Automatic</dt><dd><AvailabilityBadge value={open.auto} /></dd>
                            <dt>Override</dt>
                            <dd>
                                {open.coordinatorOverride ? (
                                    <>
                                        <AvailabilityBadge value={open.coordinatorOverride.value} />
                                        <span className="cell__sub">{open.coordinatorOverride.reason}</span>
                                    </>
                                ) : 'None'}
                            </dd>
                            <dt>Students see</dt><dd><AvailabilityBadge value={open.effective} /></dd>
                        </dl>
                        <p className="hint" style={{ marginTop: 12 }}>
                            {openHistory.length ? `Last change: ${formatDateTime(openHistory[0].at)}` : 'No overrides for this advisor yet.'}
                        </p>
                    </>
                )}
            </Modal>

            {!readOnly && editingCapacity && (
            <EditAdvisorCapacityDialog
            key={editingCapacity.id}
            advisor={editingCapacity}
            onSave={saveCapacity}
            onClose={() => setEditingCapacity(null)}
        />
        )}

            {!readOnly && editing && (
                <AvailabilityOverrideDialog key={editing.id} advisor={editing} autoValue={editing.auto} onSave={saveOverride} onClose={() => setEditing(null)} />
            )}
            {!readOnly && (
                <ConfirmationDialog
                    open={Boolean(removing)}
                    title="Remove override?"
                    message={`${removing?.name ?? 'This advisor'} will go back to automatic availability based on the number of advisees.`}
                    confirmLabel="Remove override"
                    onConfirm={removeOverride}
                    onCancel={() => setRemoving(null)}
                />
            )}
        </main>
    );
}
