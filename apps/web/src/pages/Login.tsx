import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { AuthShell } from '@/components/AuthShell';
import { Alert, Button, Input } from '@/components/ui';
import { errorMessage } from '@/lib/utils';
import { APP_NAME } from '@sims/shared';

export default function Login() {
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submitting) return;

    setError('');
    setSubmitting(true);

    try {
      await signIn(email.trim(), password);
      navigate('/dashboard', { replace: true });
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title={`Sign in to ${APP_NAME}`}
      subtitle="Continue to your internship workspace."
    >
      {error ? <Alert tone="danger">{error}</Alert> : null}

      <form onSubmit={handleSubmit} className="login-form">
        <Input
          id="login-email"
          name="email"
          placeholder="Email"
          type="email"
          autoComplete="username"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
          disabled={submitting}
        />
        <Input
          id="login-password"
          name="password"
          placeholder="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          disabled={submitting}
        />
        <Button
          type="submit"
          variant="primary"
          className="login-submit"
          loading={submitting}
          disabled={submitting}
        >
          Sign in
        </Button>
      </form>

      <p className="login-footer">
        Don’t have an account?{' '}
        <Link to="/signup">Create one</Link>
      </p>
    </AuthShell>
  );
}
