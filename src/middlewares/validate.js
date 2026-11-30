import { InvariantError } from '../exceptions/index.js';

// Middleware generik: validasi req[property] dengan schema Joi.
const validate = (schema, property = 'body') => (req, res, next) => {
  const { error, value } = schema.validate(req[property] ?? {}, { abortEarly: true });

  if (error) {
    throw new InvariantError(error.message);
  }

  if (property === 'body') req.body = value;
  return next();
};

export default validate;
