import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthShell } from '@/components/AuthShell';
import { Button, Input, Alert } from '@/components/ui';
import { APP_NAME } from '@sims/shared';

export default function Login() {
  const navigate = useNavigate();
  const [error, setError] = useState('');

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    try {
      // await signIn(email, password);
      navigate('/dashboard');
    } catch {
      setError('Login failed');
    }
  };

  return (
    <AuthShell title={`Sign in to ${APP_NAME}`} subtitle="Continue to your internship workspace.">
      {error ? <Alert tone="danger">{error}</Alert> : null}
      <form onSubmit={handleSubmit} className="login-form">
        <Input name="email" placeholder="Email" type="email" autoComplete="email" required />
        <Input name="password" placeholder="Password" type="password" autoComplete="current-password" required />
        <Button type="submit" variant="primary" className="login-submit">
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
