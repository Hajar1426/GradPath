import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api/client';
import { useToast } from '../../hooks/useToast';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';

export default function ResetPasswordPage() {
    const { code } = useParams();
    const { showToast } = useToast();
    const navigate = useNavigate();
    const [password, setPassword] = useState('');
    const [confirm, setConfirm] = useState('');
    const [errors, setErrors] = useState({});

    // 'checking', 'valid' or 'invalid': the back end knows if the link is still good (it expires after an hour).
    const [link, setLink] = useState('checking');

    useEffect(() => {
        let active = true;
        api.get(`/auth/reset-password/${code}`)
            .then(() => active && setLink('valid'))
            .catch(() => active && setLink('invalid'));
        return () => {
            active = false;
        };
    }, [code]);

    if (link === 'checking') {
        return (
            <main className="center-card">
                <p className="page__subtitle">Checking your link…</p>
            </main>
        );
    }

    if (link === 'invalid') {
        return (
            <main className="center-card">
                <h1 className="page__title">This link is not valid</h1>
                <p className="page__subtitle">The reset link was already used or has expired.</p>
                <p className="hint">
                    <Link to="/forgot-password">Request a new link</Link>
                </p>
            </main>
        );
    }

    async function handleSubmit(event) {
        event.preventDefault();
        const next = {};
        if (password.length < 8) next.password = 'Use at least 8 characters.';
        if (confirm !== password) next.confirm = 'The passwords do not match.';
        setErrors(next);
        if (Object.keys(next).length > 0) return;

        try {
            await api.post(`/auth/reset-password/${code}`, { password, confirm });
            showToast('Password updated. Sign in with your new password.');
            navigate('/sign-in', { replace: true });
        } catch (error) {
            if (error.details?.length) {
                const found = {};
                error.details.forEach((d) => { found[d.field] = d.message; });
                setErrors(found);
            } else {
                setErrors({ password: error.message });
            }
        }
    }

    return (
        <main className="center-card">
            <h1 className="page__title">Set a new password</h1>
            <p className="page__subtitle">Choose a new password for your account.</p>
            <form onSubmit={handleSubmit} noValidate style={{ marginTop: 24 }}>
                <Input
                    id="new-password"
                    label="New password"
                    type="password"
                    autoComplete="new-password"
                    hint="At least 8 characters."
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    error={errors.password}
                />
                <Input
                    id="confirm-password"
                    label="Confirm new password"
                    type="password"
                    autoComplete="new-password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    error={errors.confirm}
                />
                <Button type="submit" style={{ marginTop: 8 }}>Save new password</Button>
            </form>
        </main>
    );
}