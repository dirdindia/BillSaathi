/**
 * Generic Joi Validation Middleware
 * Validates req.body against a Joi schema.
 * Simple, reusable and returns clear error messages.
 */
export const validate = (schema) => {
  return (req, res, next) => {
    // abortEarly: false means show all errors, stripUnknown: true removes extra fields
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      // Map all error details into a clean readable array
      const errorMessages = error.details.map((detail) => detail.message.replace(/['"]/g, ""));
      return res.status(400).json({
        success: false,
        message: "Validation Error",
        errors: errorMessages,
      });
    }

    // Replace req.body with validated and sanitized data
    req.body = value;
    next();
  };
};

