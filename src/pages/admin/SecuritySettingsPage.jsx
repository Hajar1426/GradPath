import { useState } from 'react';
import PageHeader from '../../components/layout/PageHeader';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { api } from '../../api/client';
import { useData } from '../../hooks/useData';
import { useToast } from '../../hooks/useToast';
import { useSecuritySettings } from '../../hooks/useSecuritySettings';

function validateTimeout(text) {
    const value = text.trim();
    if (!value) return 'Enter a number of minutes.';
    if (!/^\d+$/.test(value)) return 'Use a whole number, for example 30.';
    const minutes = Number(value);
    if (minutes < 1 || minutes > 120) return 'Use a number between 1 and 120.';
    return '';
}

export default function SecuritySettingsPage() {
    const { updateCollection } = useData();
    const { showToast } = useToast();
    const settings = useSecuritySettings();
    const [timeout, setTimeoutText] = useState(String(settings.sessionTimeoutMinutes));
    const [error, setError] = useState('');

    async function handleSubmit(event) {
        event.preventDefault();
        const message = validateTimeout(timeout);
        setError(message);
        if (message) return;

        const minutes = Number(timeout.trim());
        if (minutes === settings.sessionTimeoutMinutes) {
            showToast('Nothing changed.');
            return;
        }
        try {
            // The back end saves the setting for everyone and writes the audit line.
            const { data: saved } = await api.patch('/settings/security', { sessionTimeoutMinutes: minutes });
            updateCollection('settings', (list) => [
                ...list.filter((s) => s.id !== 'security'),
                { id: 'security', ...saved },
            ]);
            setTimeoutText(String(saved.sessionTimeoutMinutes));
            showToast('Security settings saved.');
        } catch (err) {
            if (err.details?.length) setError(err.details[0].message);
            else showToast(err.message, 'error');
        }
    }

    return (
        <main className="page">
            <PageHeader title="Security settings" subtitle="Rules that apply to everyone who signs in." />
            <form onSubmit={handleSubmit} noValidate style={{ marginTop: 24, maxWidth: 480 }}>
                <Input
                    id="timeout"
                    label="Session timeout (minutes)"
                    inputMode="numeric"
                    hint="Users are signed out after this many minutes without activity. Between 1 and 120."
                    value={timeout}
                    onChange={(e) => setTimeoutText(e.target.value)}
                    error={error}
                />
                <Button type="submit" style={{ marginTop: 8 }}>Save settings</Button>
            </form>
        </main>
    );
}