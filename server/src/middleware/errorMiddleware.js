export function notFoundHandler(request, response, _next) {
  response.status(404).json({
    message: `Route not found: ${request.method} ${request.originalUrl}`,
  });
}

// Keep one predictable error response shape for API clients.
export function errorHandler(error, _request, response, _next) {
  const statusCode = error.statusCode || error.status || 500;

  response.status(statusCode).json({
    message: statusCode === 500 ? 'Internal server error' : error.message,
    ...(process.env.NODE_ENV === 'development' && { details: error.message }),
  });
}
