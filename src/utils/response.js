export const success = (res, { statusCode = 200, message, data } = {}) => {
  const body = { status: 'success' };
  if (message) body.message = message;
  if (data !== undefined) body.data = data;
  return res.status(statusCode).json(body);
};

export const failed = (res, statusCode, message) => res.status(statusCode).json({
  status: 'failed',
  message,
});
