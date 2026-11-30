import Joi from 'joi';

export const APPLICATION_STATUSES = ['pending', 'reviewed', 'accepted', 'rejected'];

export const postApplicationPayloadSchema = Joi.object({
  // pelamar selalu diambil dari access token; user_id di body boleh dikirim
  // tapi harus sama dengan user yang sedang login (dicek di controller)
  user_id: Joi.string(),
  job_id: Joi.string().required(),
  status: Joi.string().valid(...APPLICATION_STATUSES).default('pending'),
});

export const putApplicationPayloadSchema = Joi.object({
  status: Joi.string().valid(...APPLICATION_STATUSES).required(),
});
