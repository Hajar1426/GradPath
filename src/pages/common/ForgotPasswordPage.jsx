import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { getEmailError } from '../../utils/emailRules';

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');
    const [sent, setSent] = useState(false);
    const [code, setCode] = useState(null);

    async function handleSubmit(event) {
        event.preventDefault();
        const emailError = getEmailError(email);
        if (emailError) {
            setError(emailError);
            return;
        }
        setError('');

        try {
            // The back end always gives the same answer, so nobody can find out which emails have accounts.
            const { data: result } = await api.post('/auth/forgot-password', { email: email.trim() });
            setCode(result.resetCode ?? null); // only sent outside production (no real email in this prototype)
            setSent(true);
        } catch (err) {
            setError(err.message);
        }
    }

    return (
        <main className="center-card">
            <p className="hint">
                <Link to="/sign-in">← Back to sign in</Link>
            </p>

            {sent ? (
                <>
                    <h1 className="page__title">Check your email</h1>
                    <p className="page__subtitle">
                        If an active account exists for {email.trim()}, we sent a link to reset the password.
                    </p>
                    {code && (
                        <p className="hint" role="status">
                            <Link to={`/reset-password/${code}`}>Open reset email (demo)</Link>
                        </p>
                    )}
                </>
            ) : (
                <>
                    <h1 className="page__title">Forgot your password?</h1>
                    <p className="page__subtitle">Enter your university email and we will send you a reset link.</p>
                    <form onSubmit={handleSubmit} noValidate style={{ marginTop: 24 }}>
                        <Input
                            id="email"
                            label="Email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            error={error}
                        />
                        <Button type="submit" style={{ marginTop: 8 }}>Send reset link</Button>
                    </form>
                </>
            )}
        </main>
    );
}