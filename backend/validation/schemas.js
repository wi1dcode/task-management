const sanitizeHtml = require('sanitize-html');
const { z } = require('zod');

function toPlainText(value) {
  return sanitizeHtml(value, {
    allowedTags: [],
    allowedAttributes: {},
  }).trim();
}

const username = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Le nom d’utilisateur doit contenir au moins 3 caractères')
  .max(30, 'Le nom d’utilisateur ne peut pas dépasser 30 caractères')
  .regex(/^[a-z0-9_-]+$/, 'Utilisez uniquement des lettres, chiffres, tirets et underscores');

const strongPassword = z
  .string()
  .min(10, 'Le mot de passe doit contenir au moins 10 caractères')
  .max(72, 'Le mot de passe est trop long')
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Le mot de passe est trop long')
  .regex(/[A-Za-z]/, 'Le mot de passe doit contenir une lettre')
  .regex(/[0-9]/, 'Le mot de passe doit contenir un chiffre');

const loginPassword = z
  .string()
  .min(1, 'Le mot de passe est requis')
  .max(72, 'Le mot de passe est trop long')
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Le mot de passe est trop long');

const title = z
  .string()
  .max(300, 'Le titre est trop long')
  .transform(toPlainText)
  .pipe(
    z
      .string()
      .min(1, 'Le titre est requis')
      .max(120, 'Le titre ne peut pas dépasser 120 caractères')
  );

const description = z
  .string()
  .max(2000, 'La description est trop longue')
  .transform(toPlainText)
  .pipe(z.string().max(1000, 'La description ne peut pas dépasser 1000 caractères'));

const registerSchema = z
  .object({
    username,
    password: strongPassword,
  })
  .strict();

const loginSchema = z
  .object({
    username,
    password: loginPassword,
  })
  .strict();

const createTaskSchema = z
  .object({
    title,
    description: description.default(''),
  })
  .strict();

const updateTaskSchema = z
  .object({
    title: title.optional(),
    description: description.optional(),
    isCompleted: z.boolean().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, 'Aucune modification fournie');

module.exports = {
  createTaskSchema,
  loginSchema,
  registerSchema,
  toPlainText,
  updateTaskSchema,
};
