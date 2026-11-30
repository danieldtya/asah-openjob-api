import Joi from 'joi';

export const companyPayloadSchema = Joi.object({
  name: Joi.string().trim().min(1).required(),
  location: Joi.string().trim().min(1).required(),
  description: Joi.string().allow('', null),
});
