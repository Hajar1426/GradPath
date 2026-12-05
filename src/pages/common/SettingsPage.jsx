import { useEffect, useState } from 'react';
import PageHeader from '../../components/layout/PageHeader';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import ConfirmationDialog from '../../components/common/ConfirmationDialog';
import { useAuth } from '../../hooks/useAuth';
import { useData } from '../../hooks/useData';
import { useToast } from '../../hooks/useToast';
import { api } from '../../api/client';

function Section({ title, description, children }) {
    return (
        <section className="settings-section">
            <h2 className="settings-section__title">{title}</h2>
            {description && <p className="settings-section__text">{description}</p>}
            {children}
        </section>
    );
}

function AccountSection() {
    const { currentUser } = useAuth();
    const role = currentUser.role.charAt(0).toUpperCase() + currentUser.role.slice(1);

    return (
        <Section
            title="Account"
            description="These details come from the university and cannot be changed here."
        >
            <Input label="Full name" value={currentUser.name} readOnly />
            <Input label="University email" value={currentUser.email} readOnly />
            <Input label="Role" value={role} readOnly />
        </Section>
    );
}

function PasswordSection() {
    const { showToast } = useToast();
    const [form, setForm] = useState({ current: '', next: '', confirm: '' });
    const [errors, setErrors] = useState({});
    const [saving, setSaving] = useState(false);

    function setField(field, value) {
        setForm((prev) => ({ ...prev, [field]: value }));
    }

    async function handleSubmit(event) {
        event.preventDefault();
        const found = {};
        if (!form.current) found.current = 'Enter your current password.';
        if (form.next.length < 8) found.next = 'Password must be at least 8 characters.';
        else if (form.next === form.current) found.next = 'Choose a different password.';
        if (form.confirm !== form.next) found.confirm = 'Passwords do not match.';
        setErrors(found);
        if (Object.keys(found).length > 0) return;

        setSaving(true);
        try {
            // The server checks the current password and records the audit event.
            await api.post('/auth/change-password', form);
            setForm({ current: '', next: '', confirm: '' });
            showToast('Password changed.');
        } catch (error) {
            const fromServer = {};
            (error.details ?? []).forEach((d) => { fromServer[d.field] = d.message; });
            if (Object.keys(fromServer).length > 0) setErrors(fromServer);
            else showToast(error.message);
        } finally {
            setSaving(false);
        }
    }

    return (
        <Section title="Change password" description="Use at least 8 characters.">
            <form onSubmit={handleSubmit} noValidate>
                <Input label="Current password" type="password" value={form.current} error={errors.current}
                       onChange={(e) => setField('current', e.target.value)} />
                <Input label="New password" type="password" value={form.next} error={errors.next}
                       onChange={(e) => setField('next', e.target.value)} />
                <Input label="Confirm new password" type="password" value={form.confirm} error={errors.confirm}
                       onChange={(e) => setField('confirm', e.target.value)} />
                <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Change password'}</Button>
            </form>
        </Section>
    );
}

function PreferencesSection() {
    const { currentUser } = useAuth();
    const { updateCollection } = useData();
    const { showToast } = useToast();
    const [form, setForm] = useState({
        emailUpdates: true,
        announcements: true,
        ...currentUser.preferences,
    });

    // Show what the database holds, in case it was changed on another device.
    useEffect(() => {
        api.get('/auth/me')
            .then((body) => body.data.preferences && setForm((prev) => ({ ...prev, ...body.data.preferences })))
            .catch(() => {});
    }, []);

    function setPref(field, value) {
        setForm((prev) => ({ ...prev, [field]: value }));
    }

    async function handleSubmit(event) {
        event.preventDefault();
        try {
            await api.patch('/auth/me/preferences', form);
            updateCollection('users', (list) =>
                list.map((u) => (u.id === currentUser.id ? { ...u, preferences: form } : u)),
            );
            showToast('Preferences saved.');
        } catch (error) {
            showToast(error.message);
        }
    }

    return (
        <Section title="Notification preferences" description="In-app notifications are always on.">
            <form onSubmit={handleSubmit}>
                <label className="check">
                    <input type="checkbox" checked={form.emailUpdates}
                           onChange={(e) => setPref('emailUpdates', e.target.checked)} />
                    Email me about plan, report and authorization updates
                </label>
                <label className="check">
                    <input type="checkbox" checked={form.announcements}
                           onChange={(e) => setPref('announcements', e.target.checked)} />
                    Email me when a new announcement is published
                </label>
                <Button type="submit">Save preferences</Button>
            </form>
        </Section>
    );
}

function DemoDataSection() {
    const { resetData } = useData();
    const { showToast } = useToast();
    const [open, setOpen] = useState(false);

    function handleConfirm() {
        resetData();
        setOpen(false);
        showToast('Demo data was reset.');
    }

    return (
        <Section
            title="Demo data"
            description="This prototype saves data in your browser. Reset it to return to the starting accounts and sample data."
        >
            <Button variant="danger" onClick={() => setOpen(true)}>Reset demo data</Button>
            <ConfirmationDialog
                open={open}
                title="Reset demo data?"
                message="Accounts you created and any changes you made will be removed. The starting demo accounts come back."
                confirmLabel="Reset"
                variant="danger"
                onCancel={() => setOpen(false)}
                onConfirm={handleConfirm}
            />
        </Section>
    );
}

export default function SettingsPage() {
    return (
        <main className="page">
            <PageHeader title="Settings" subtitle="Manage your profile, password and notifications." />
            <AccountSection />
            <PasswordSection />
            <PreferencesSection />
            <DemoDataSection />
        </main>
    );
}