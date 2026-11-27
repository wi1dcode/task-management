const usernamePattern = /^[a-zA-Z0-9_-]+$/;

export function validateUsername(username) {
  const value = username.trim();
  if (value.length < 3 || value.length > 30) {
    return 'Le nom d’utilisateur doit contenir entre 3 et 30 caractères.';
  }
  if (!usernamePattern.test(value)) {
    return 'Utilisez uniquement des lettres, chiffres, tirets et underscores.';
  }
  return '';
}

export function validatePassword(password) {
  if (password.length < 10 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Le mot de passe doit contenir au moins 10 caractères, une lettre et un chiffre.';
  }
  if (new TextEncoder().encode(password).length > 72) {
    return 'Le mot de passe est trop long.';
  }
  return '';
}

export function validateTask(title, description = '') {
  const normalizedTitle = title.trim();
  if (!normalizedTitle) {
    return 'Le titre est requis.';
  }
  if (normalizedTitle.length > 120) {
    return 'Le titre ne peut pas dépasser 120 caractères.';
  }
  if (description.trim().length > 1000) {
    return 'La description ne peut pas dépasser 1000 caractères.';
  }
  return '';
}
