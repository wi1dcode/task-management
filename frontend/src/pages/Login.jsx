import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import { getErrorMessage } from '../utils/errors';
import { validateUsername } from '../utils/validation';

function Login({ onAuthenticated }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    const usernameError = validateUsername(username);
    if (usernameError || !password) {
      setError(usernameError || 'Le mot de passe est requis.');
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      await api.post('/auth/login', { username: username.trim(), password });
      onAuthenticated();
      navigate('/tasks', { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Connexion impossible.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="auth-card" aria-labelledby="login-title">
      <h1 id="login-title">Connexion</h1>
      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="login-username">Nom d’utilisateur</label>
          <input
            id="login-username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoComplete="username"
            minLength={3}
            maxLength={30}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="login-password">Mot de passe</label>
          <input
            id="login-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
          />
        </div>
        {error && <p className="error-message" role="alert">{error}</p>}
        <button className="primary-button" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Connexion…' : 'Se connecter'}
        </button>
      </form>
      <p className="auth-link">Pas encore de compte ? <Link to="/register">S’inscrire</Link></p>
    </section>
  );
}

export default Login;
