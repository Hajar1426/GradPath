import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api/client';

export default function ActivatePage() {
    const { code } = useParams();
    // The back end knows which pending account owns this link.
    const [state, setState] = useState({ status: 'loading', person: null, error: '' });
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        let active = true;
        api.get(`/auth/activate/${code}`)
            .then(({ data }) => active && setState({ status: 'ready', person: data, error: '' }))
            .catch(() => active && setState({ status: 'invalid', person: null, error: '' }));
        return () => {
            active = false;
        };
    }, [code]);

    async function handleActivate() {
        setBusy(true);
        try {
            await api.post(`/auth/activate/${code}`);
            setState((prev) => ({ ...prev, status: 'done' }));
        } catch (error) {
            setState((prev) => ({ ...prev, error: error.message }));
        } finally {
            setBusy(false);
        }
    }

    if (state.status === 'loading') {
        return (
            <main className="center-card">
                <p className="page__subtitle">Checking your link…</p>
            </main>
        );
    }

    if (state.status === 'done') {
        return (
            <main className="center-card">
                <h1 className="page__title">Account activated</h1>
                <p className="page__subtitle">Your account is ready. You can sign in now.</p>
                <p style={{ marginTop: 24 }}>
                    <Link className="btn" to="/sign-in">Sign in</Link>
                </p>
            </main>
        );
    }

    if (state.status === 'invalid') {
        return (
            <main className="center-card">
                <h1 className="page__title">Link not valid</h1>
                <p className="page__subtitle">
                    This activation link is not valid, or it was already used. Try signing in, and request a new
                    activation email if needed.
                </p>
                <p style={{ marginTop: 24 }}>
                    <Link className="btn" to="/sign-in">Go to sign in</Link>
                </p>
            </main>
        );
    }

    return (
        <main className="center-card">
            <h1 className="page__title">Activate your account</h1>
            <p className="page__subtitle">
                Hello {state.person.name}. Confirm that {state.person.email} is your university email to finish
                setting up your account.
            </p>
            {state.error && <p className="error" role="alert">{state.error}</p>}
            <p style={{ marginTop: 24 }}>
                <button className="btn" onClick={handleActivate} disabled={busy}>Activate account</button>
            </p>
        </main>
    );
}
