function validateBody(schema) {
  return function validate(req, res, next) {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const errors = result.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }));

      return res.status(422).json({ message: 'Données invalides', errors });
    }

    req.validatedBody = result.data;
    return next();
  };
}

module.exports = { validateBody };
