import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import PageHeader from '../../components/layout/PageHeader';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import EmptyState from '../../components/common/EmptyState';
import ConfirmationDialog from '../../components/common/ConfirmationDialog';
import OfferingWarnings from '../../components/coordinator/OfferingWarnings';
import { getOfferingWarnings } from '../../utils/offeringWarnings';
import { useData } from '../../hooks/useData';
import { useToast } from '../../hooks/useToast';
import { useReadOnly } from '../../hooks/useReadOnly';
import { PUBLISH_STATUS } from '../../data/statusValues';
import { COURSE_CODE_PATTERN, TERM_PATTERN, normalizeCourseCode } from '../../utils/importRules';
import { saveOffering } from '../../api/offerings';
import { formatDateTime } from '../../utils/formatDate';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu'];
const EMPTY = { courseCode: '', term: '', section: '01', instructor: '', days: '', time: '', seats: '' };

function toForm(offering) {
    const [start = '', end = ''] = (offering.time ?? '').split('-');
    return { ...EMPTY, ...offering, seats: String(offering.seats ?? ''), start, end };
}

// The server's field names -> the form field that shows the message.
const SERVER_FIELD = { courseCode: 'courseCode', term: 'term', section: 'section', seats: 'seats', time: 'time', days: 'time', '': 'time' };

// course: the catalog entry for the code, or undefined.
function validate(form, course) {
    const errors = {};
    const code = normalizeCourseCode(form.courseCode);
    if (!COURSE_CODE_PATTERN.test(code)) errors.courseCode = 'Enter a course code like ICS 553.';
    else if (!course) errors.courseCode = `${code} is not in the course catalog.`;
    if (!TERM_PATTERN.test(form.term.trim())) errors.term = 'Enter a 3-digit term, like 261.';
    if (!/^\d{1,2}$/.test(form.section.trim())) errors.section = 'Enter a section number, like 01.';
    if (form.seats === '' || !/^\d+$/.test(form.seats) || Number(form.seats) > 200) errors.seats = 'Enter a whole number of seats from 0 to 200.';
    if ((form.start && !form.end) || (!form.start && form.end)) errors.time = 'Enter both a start and an end time, or neither.';
    else if (form.start && form.end && form.start >= form.end) errors.time = 'The end time must be after the start time.';
    return errors;
}

export default function OfferingEditorPage() {
    const { id } = useParams();
    const isNew = id === 'new';
    const { data, updateCollection } = useData();
    const { showToast } = useToast();
    const readOnly = useReadOnly();
    const navigate = useNavigate();
    const offerings = data.offerings ?? [];
    const existing = offerings.find((o) => o.id === id);
    const [form, setForm] = useState(() => (existing ? toForm(existing) : { ...EMPTY, start: '', end: '' }));
    const [errors, setErrors] = useState({});
    const [confirmPublish, setConfirmPublish] = useState(false);
    const [saving, setSaving] = useState(false);

    if (!isNew && !existing) {
        return (
            <main className="page">
                <EmptyState title="Offering not found" message="It may have been removed." action={<Link className="btn btn--ghost" to="/coordinator/offerings">Back to offerings</Link>} />
            </main>
        );
    }
    if (isNew && readOnly) {
        return (
            <main className="page">
                <EmptyState title="View only" message="Only the coordinator can create offerings." action={<Link className="btn btn--ghost" to="/coordinator/offerings">Back to offerings</Link>} />
            </main>
        );
    }

    const course = (data.courses ?? []).find((c) => c.code === normalizeCourseCode(form.courseCode));
    const draft = {
        id: existing?.id ?? 'new',
        courseCode: normalizeCourseCode(form.courseCode),
        // Title and area come from the course catalog (the server copies them the same way).
        title: course?.title ?? '',
        area: course?.area ?? null,
        term: form.term.trim(),
        section: form.section.trim().padStart(2, '0'),
        instructor: form.instructor.trim(),
        days: form.days,
        time: form.start && form.end ? `${form.start}-${form.end}` : '',
        seats: form.seats === '' ? '' : Number(form.seats),
    };
    const warnings = form.courseCode && form.term ? getOfferingWarnings(draft, offerings, data.courses) : [];

    function setField(field, value) {
        setForm((prev) => ({ ...prev, [field]: value }));
        setErrors((prev) => ({ ...prev, [field]: undefined }));
    }

    function toggleDay(day) {
        const chosen = form.days.split(/\s+/).filter(Boolean);
        const next = chosen.includes(day) ? chosen.filter((d) => d !== day) : [...chosen, day];
        setField('days', DAYS.filter((d) => next.includes(d)).join(' '));
    }

    async function save(status) {
        setConfirmPublish(false);
        const found = validate(form, course);
        setErrors(found);
        if (Object.keys(found).length) {
            showToast('Fix the highlighted fields first.', 'error');
            return;
        }
        setSaving(true);
        try {
            // The server saves it, records it in the audit log, and answers with its copy.
            const saved = await saveOffering({ ...draft, status }, isNew);
            updateCollection('offerings', (list) =>
                list.some((o) => o.id === saved.id) ? list.map((o) => (o.id === saved.id ? saved : o)) : [...list, saved],
            );
            showToast(status === PUBLISH_STATUS.PUBLISHED ? `${saved.courseCode} published. Students can now see it.` : `${saved.courseCode} saved.`);
            navigate('/coordinator/offerings');
        } catch (error) {
            // 400: show each message under its field. 409: the same course, term and section already exists.
            const fromServer = {};
            error.details?.forEach((d) => {
                const key = SERVER_FIELD[d.field];
                if (key && !fromServer[key]) fromServer[key] = d.message;
            });
            if (error.status === 409) fromServer.section = 'This course already has this section in this term.';
            setErrors(fromServer);
            showToast(`Could not save: ${error.message}`, 'error');
        } finally {
            setSaving(false);
        }
    }

    if (readOnly) {
        return (
            <main className="page">
                <Link className="back-link" to="/coordinator/offerings">← Back to offerings</Link>
                <PageHeader title={`${existing.courseCode} · ${existing.title}`} subtitle={`Last updated ${formatDateTime(existing.updatedAt)}`} />
                <dl className="detail-list">
                    <dt>Status</dt><dd><StatusBadge status={existing.status} /></dd>
                    <dt>Area</dt><dd>Area {existing.area ?? '—'}</dd>
                    <dt>Term and section</dt><dd>{existing.term} · section {existing.section}</dd>
                    <dt>Instructor</dt><dd>{existing.instructor || 'Not set'}</dd>
                    <dt>Schedule</dt><dd>{existing.days && existing.time ? `${existing.days} ${existing.time}` : 'Times not set'}</dd>
                    <dt>Seats</dt><dd>{existing.seats}</dd>
                </dl>
                <OfferingWarnings warnings={getOfferingWarnings(existing, offerings, data.courses)} />
            </main>
        );
    }

    const chosenDays = form.days.split(/\s+/).filter(Boolean);
    const currentStatus = existing?.status ?? PUBLISH_STATUS.DRAFT;

    return (
        <main className="page">
            <Link className="back-link" to="/coordinator/offerings">← Back to offerings</Link>
            <div className="page__toolbar">
                <PageHeader title={isNew ? 'New offering' : `Edit ${existing.courseCode}`} subtitle="Required fields are marked with *. The title and area come from the course catalog. Warnings do not stop you from saving." />
                {!isNew && <StatusBadge status={currentStatus} />}
            </div>
            <form
                className="form-grid"
                noValidate
                onSubmit={(e) => {
                    e.preventDefault();
                    save(currentStatus === PUBLISH_STATUS.PUBLISHED ? PUBLISH_STATUS.PUBLISHED : PUBLISH_STATUS.DRAFT);
                }}
            >
                <Input label="Course code" required value={form.courseCode} onChange={(e) => setField('courseCode', e.target.value)} error={errors.courseCode} hint="For example ICS 553" />
                <dl className="detail-list form-grid__wide" style={{ margin: 0 }}>
                    <dt>Course title</dt><dd>{course?.title ?? <span className="cell__sub">Enter a course code from the catalog</span>}</dd>
                    <dt>Area</dt><dd>{course ? (course.area ? `Area ${course.area}` : 'No area') : '—'}</dd>
                </dl>
                <Input label="Term" required value={form.term} onChange={(e) => setField('term', e.target.value)} error={errors.term} hint="3 digits, for example 261" inputMode="numeric" />
                <Input label="Section" required value={form.section} onChange={(e) => setField('section', e.target.value)} error={errors.section} />
                <Input label="Instructor" value={form.instructor} onChange={(e) => setField('instructor', e.target.value)} />
                <Input label="Seats" required value={form.seats} onChange={(e) => setField('seats', e.target.value)} error={errors.seats} inputMode="numeric" />
                <fieldset className="checkbox-group form-grid__wide">
                    <legend>Days</legend>
                    {DAYS.map((day) => (
                        <label key={day} className="checkbox">
                            <input type="checkbox" checked={chosenDays.includes(day)} onChange={() => toggleDay(day)} />
                            {day}
                        </label>
                    ))}
                </fieldset>
                <Input label="Start time" type="time" value={form.start} onChange={(e) => setField('start', e.target.value)} error={errors.time} />
                <Input label="End time" type="time" value={form.end} onChange={(e) => setField('end', e.target.value)} />
                <div className="form-grid__wide">
                    <OfferingWarnings warnings={warnings} />
                </div>
                <div className="form-actions form-grid__wide">
                    <Button variant="ghost" onClick={() => navigate('/coordinator/offerings')}>Cancel</Button>
                    {currentStatus === PUBLISH_STATUS.PUBLISHED ? (
                        <Button type="submit" disabled={saving}>Save changes</Button>
                    ) : (
                        <>
                            <Button variant="ghost" type="submit" disabled={saving}>Save draft</Button>
                            <Button onClick={() => setConfirmPublish(true)} disabled={saving}>Publish</Button>
                        </>
                    )}
                </div>
            </form>
            <ConfirmationDialog
                open={confirmPublish}
                title="Publish this offering?"
                message="Students will see it on the course offerings page and can add it to their plan."
                confirmLabel="Publish"
                onConfirm={() => save(PUBLISH_STATUS.PUBLISHED)}
                onCancel={() => setConfirmPublish(false)}
            />
        </main>
    );
}
