import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import './Header.css';

function Header({ isAuthenticated, onLogout }) {
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    await onLogout();
    setIsLoggingOut(false);
  };

  return (
    <header className="site-header">
      <nav className="navigation" aria-label="Navigation principale">
        <NavLink className="brand" to={isAuthenticated ? '/tasks' : '/login'}>
          Mes tâches
        </NavLink>
        <div className="navigation-links">
          {isAuthenticated ? (
            <button
              type="button"
              className="nav-button"
              onClick={handleLogout}
              disabled={isLoggingOut}
            >
              {isLoggingOut ? 'Déconnexion…' : 'Déconnexion'}
            </button>
          ) : (
            <>
              <NavLink to="/login">Connexion</NavLink>
              <NavLink to="/register">Créer un compte</NavLink>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

export default Header;
