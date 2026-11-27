import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api';
import { getErrorMessage } from '../utils/errors';
import { validatePassword, validateUsername } from '../utils/validation';

function Register({ onAuthenticated }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validationError = validateUsername(username) || validatePassword(password);
    if (validationError || password !== confirmation) {
      setError(validationError || 'Les mots de passe ne correspondent pas.');
      return;
    }

    setError('');
    setIsSubmitting(true);
    try {
      await api.post('/auth/register', { username: username.trim(), password });
      onAuthenticated();
      navigate('/tasks', { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Inscription impossible.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="auth-card" aria-labelledby="register-title">
      <h1 id="register-title">Créer un compte</h1>
      <form onSubmit={handleSubmit}>
        <div className="field">
          <label htmlFor="register-username">Nom d’utilisateur</label>
          <input
            id="register-username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            autoComplete="username"
            minLength={3}
            maxLength={30}
            required
          />
        </div>
        <div className="field">
          <label htmlFor="register-password">Mot de passe</label>
          <input
            id="register-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
            minLength={10}
            maxLength={72}
            required
          />
          <small>10 caractères minimum, avec au moins une lettre et un chiffre.</small>
        </div>
        <div className="field">
          <label htmlFor="register-confirmation">Confirmer le mot de passe</label>
          <input
            id="register-confirmation"
            type="password"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            autoComplete="new-password"
            required
          />
        </div>
        {error && <p className="error-message" role="alert">{error}</p>}
        <button className="primary-button" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Création…' : 'Créer le compte'}
        </button>
      </form>
      <p className="auth-link">Déjà inscrit ? <Link to="/login">Se connecter</Link></p>
    </section>
  );
}

export default Register;
