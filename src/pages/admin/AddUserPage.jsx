import { useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../../components/layout/PageHeader';
import Input from '../../components/common/Input';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';
import { api } from '../../api/client';
import { useData } from '../../hooks/useData';
import { useToast } from '../../hooks/useToast';
import { ROLES } from '../../data/statusValues';
import { getEmailError } from '../../utils/emailRules';

const ROLE_OPTIONS = [
    { value: ROLES.STUDENT, label: 'Student' },
    { value: ROLES.ADVISOR, label: 'Advisor' },
    { value: ROLES.COORDINATOR, label: 'Coordinator' },
    { value: ROLES.DEAN, label: 'Dean' },
    { value: ROLES.CHAIRPERSON, label: 'Chairperson' },
    { value: ROLES.ADMIN, label: 'Admin' },
];

const EMPTY_FORM = { name: '', email: '', role: ROLES.STUDENT, password: '' };

export default function AddUserPage() {
    const { updateCollection } = useData();
    const { showToast } = useToast();
    const [form, setForm] = useState(EMPTY_FORM);
    const [errors, setErrors] = useState({});
    const [created, setCreated] = useState(null);
    const [busy, setBusy] = useState(false);

    const isStudent = form.role === ROLES.STUDENT;

    function setField(field, value) {
        setForm((prev) => ({ ...prev, [field]: value }));
    }

    function validate() {
        const next = {};
        if (!isStudent && !form.name.trim()) next.name = 'Enter the full name.';
        const emailError = getEmailError(form.email.trim());
        if (emailError) next.email = emailError;
        if (form.password.length < 8) next.password = 'Use at least 8 characters.';
        return next;
    }

    async function handleSubmit(event) {
        event.preventDefault();
        const next = validate();
        setErrors(next);
        if (Object.keys(next).length > 0) return;

        const email = form.email.trim().toLowerCase();
        setBusy(true);
        try {
            // The back end checks the approved student list and duplicate emails, hashes the temporary password
            // and writes the audit line.
            const { data: user, activationCode } = await api.post('/users', {
                role: form.role,
                ...(isStudent ? {} : { name: form.name.trim() }),
                email,
                password: form.password,
            });
            if (isStudent) {
                updateCollection('studentRoster', (list) =>
                    list.map((r) => (r.email.toLowerCase() === email ? { ...r, hasAccount: true } : r)),
                );
            }
            showToast(`Account created for ${user.name}.`);
            setCreated({ name: user.name, email, activationCode });
        } catch (error) {
            if (error.details?.length) {
                const found = {};
                error.details.forEach((d) => { found[d.field] = d.message; });
                setErrors(found);
            } else if (error.status === 409) {
                setErrors({ email: error.message });
            } else {
                showToast(error.message, 'error');
            }
        } finally {
            setBusy(false);
        }
    }

    function addAnother() {
        setForm(EMPTY_FORM);
        setErrors({});
        setCreated(null);
    }

    if (created) {
        return (
            <main className="page">
                <PageHeader title="Account created" subtitle={`${created.name} was added as a pending account.`} />
                <p style={{ maxWidth: 560 }}>
                    We sent an activation link to {created.email}. They must activate the account before signing in,
                    then use the temporary password you set.
                </p>
                <p className="hint">
                    Prototype note: no real email is sent. Use the button below to open the link as if it was in
                    their inbox.
                </p>
                <div className="table__actions" style={{ marginTop: 16 }}>
                    {created.activationCode && (
                        <Link className="btn" to={`/activate/${created.activationCode}`}>
                            Open activation email (demo)
                        </Link>
                    )}
                    <Button variant="ghost" onClick={addAnother}>Add another user</Button>
                    <Link className="btn btn--ghost" to="/admin/users">Back to user accounts</Link>
                </div>
            </main>
        );
    }

    return (
        <main className="page">
            <p className="hint">
                <Link to="/admin/users">← Back to user accounts</Link>
            </p>
            <PageHeader title="Add user" subtitle="Create an account. The user activates it from an emailed link." />
            <form onSubmit={handleSubmit} noValidate style={{ marginTop: 24, maxWidth: 480 }}>
                <Select
                    id="role"
                    label="Role"
                    options={ROLE_OPTIONS}
                    value={form.role}
                    onChange={(e) => setField('role', e.target.value)}
                    hint={isStudent ? 'Students must be on the approved list. Their name, degree and study load come from it.' : undefined}
                />
                {!isStudent && (
                    <Input
                        id="name"
                        label="Full name"
                        value={form.name}
                        onChange={(e) => setField('name', e.target.value)}
                        error={errors.name}
                    />
                )}
                <Input
                    id="email"
                    label="University email"
                    type="email"
                    value={form.email}
                    onChange={(e) => setField('email', e.target.value)}
                    error={errors.email}
                />
                <Input
                    id="password"
                    label="Temporary password"
                    type="password"
                    autoComplete="new-password"
                    hint="At least 8 characters. Share it with the user securely. They can change it in Settings."
                    value={form.password}
                    onChange={(e) => setField('password', e.target.value)}
                    error={errors.password}
                />
                <Button type="submit" disabled={busy} style={{ marginTop: 8 }}>Create account</Button>
            </form>
        </main>
    );
}