import mongoose from 'mongoose';

export function getHealth(_request, response) {
  const databaseReady = mongoose.connection.readyState === 1;
  return response.status(databaseReady ? 200 : 503).json({
    status: databaseReady ? 'ok' : 'unavailable',
    service: 'CareerPilot AI API',
  });
}
