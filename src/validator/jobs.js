import Joi from 'joi';

export const JOB_TYPES = ['full-time', 'part-time', 'contract', 'internship', 'freelance'];
export const EXPERIENCE_LEVELS = ['entry', 'junior', 'mid', 'senior', 'lead'];
export const LOCATION_TYPES = ['remote', 'onsite', 'hybrid'];
export const JOB_STATUSES = ['open', 'close'];

export const jobPayloadSchema = Joi.object({
  company_id: Joi.string().required(),
  category_id: Joi.string().required(),
  title: Joi.string().trim().min(1).required(),
  description: Joi.string().allow('', null),
  job_type: Joi.string().valid(...JOB_TYPES),
  experience_level: Joi.string().valid(...EXPERIENCE_LEVELS),
  location_type: Joi.string().valid(...LOCATION_TYPES),
  location_city: Joi.string().allow('', null),
  salary_min: Joi.number().integer().min(0).allow(null),
  salary_max: Joi.number().integer().min(Joi.ref('salary_min')).allow(null)
    .messages({ 'number.min': '"salary_max" tidak boleh lebih kecil dari "salary_min"' }),
  is_salary_visible: Joi.boolean().default(true),
  status: Joi.string().valid(...JOB_STATUSES).default('open'),
});

export const jobQuerySchema = Joi.object({
  title: Joi.string().allow(''),
  'company-name': Joi.string().allow(''),
});
