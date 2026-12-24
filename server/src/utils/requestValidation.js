const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const requireObjectId = (value, label = 'id') => {
  if (typeof value !== 'string' || !/^[a-f\d]{24}$/i.test(value)) {
    throw createError(`Invalid ${label}`);
  }
};

const requireBody = (body, allowedFields) => {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw createError('Request body must be a JSON object');
  }

  const keys = Object.keys(body);
  if (!keys.length) throw createError('Request body must include at least one field');

  const unsupportedField = keys.find((key) => !allowedFields.includes(key));
  if (unsupportedField) throw createError(`Unsupported field: ${unsupportedField}`);
  return body;
};

const requireEnum = (value, allowedValues, label) => {
  if (value !== undefined && !allowedValues.includes(value)) {
    throw createError(`Invalid ${label}. Allowed values: ${allowedValues.join(', ')}`);
  }
};

module.exports = { createError, requireObjectId, requireBody, requireEnum };
