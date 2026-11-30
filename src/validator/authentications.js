import Joi from 'joi';

export const postAuthenticationPayloadSchema = Joi.object({
  email: Joi.string().required(),
  password: Joi.string().required(),
});

export const refreshTokenPayloadSchema = Joi.object({
  refreshToken: Joi.string().required(),
});
