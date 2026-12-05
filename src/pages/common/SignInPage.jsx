import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { HOME_BY_ROLE } from '../../utils/roles';
import { api } from '../../api/client';
import BackLink from '../../components/common/BackLink';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { getEmailError } from '../../utils/emailRules';

const MESSAGES = {
    invalid: 'Email or password is incorrect.',
    disabled: 'This account is disabled. Contact the administrator.',
    pending: 'This account is not activated yet. Check your activation email.',
    network: 'We could not reach the server. Try again in a moment.',
};

export default function SignInPage() {
    const { currentUser, signIn } = useAuth();
    const navigate = useNavigate();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [pending, setPending] = useState(false);
    const [resendCode, setResendCode] = useState(null);

    if (currentUser) {
        return <Navigate to={HOME_BY_ROLE[currentUser.role]} replace />;
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setPending(false);
        setResendCode(null);
        const emailError = getEmailError(email);
        if (emailError) {
            setError(emailError);
            return;
        }
        if (!password) {
            setError('Enter your password.');
            return;
        }
        const result = await signIn(email, password);
        if (!result.ok) {
            setError(MESSAGES[result.error]);
            setPending(result.error === 'pending');
            return;
        }
        navigate(HOME_BY_ROLE[result.user.role], { replace: true });
    }

    async function handleResend() {
        try {
            const { data: result } = await api.post('/auth/resend-activation', { email: email.trim() });
            // No real email is sent in this prototype: the server returns the code outside production.
            setResendCode(result.activationCode ?? 'sent');
        } catch (err) {
            setError(err.message);
        }
    }

    return (
        <main className="center-card">
            <BackLink />
            <h1 className="page__title">Sign in</h1>
            <p className="page__subtitle">Use your university email.</p>
            <form onSubmit={handleSubmit} noValidate style={{ marginTop: 24 }}>
                <Input id="email" label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                <Input id="password" label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
                <p className="hint">
                    <Link to="/forgot-password">Forgot password?</Link>
                </p>
                {error && <p className="error" role="alert">{error}</p>}
                {pending && !resendCode && (
                    <p>
                        <button type="button" className="btn btn--ghost" onClick={handleResend}>
                            Resend activation email
                        </button>
                    </p>
                )}
                {resendCode && (
                    <p className="hint" role="status">
                        Activation email sent again.{' '}
                        {resendCode !== 'sent' && <Link to={`/activate/${resendCode}`}>Open activation email (demo)</Link>}
                    </p>
                )}
                <Button type="submit" style={{ marginTop: 8 }}>Sign in</Button>            </form>
            <p className="hint">
                New here? <Link to="/sign-up">Create an account</Link>
            </p>
            <p className="hint">
                Demo accounts (password demo1234): student@, advisor@, coordinator@, admin@, dean@ and chairperson@kfupm.edu.sa            </p>
        </main>
    );
}