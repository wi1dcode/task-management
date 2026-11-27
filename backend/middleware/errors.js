class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function notFound(req, res) {
  res.status(404).json({ message: 'Ressource introuvable' });
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
    return res.status(400).json({ message: 'Corps JSON invalide' });
  }

  if (error instanceof HttpError) {
    return res.status(error.status).json({ message: error.message });
  }

  if (error?.name === 'ValidationError') {
    return res.status(422).json({ message: 'Données invalides' });
  }

  req.log?.error({ err: error }, 'Request failed');
  return res.status(500).json({ message: 'Erreur interne du serveur' });
}

module.exports = { HttpError, errorHandler, notFound };
