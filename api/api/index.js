// Vercel entry: builds the Nest app once per cold start and hands requests to Express.
const { createApp } = require('../dist/main');

let server;
module.exports = async (req, res) => {
  if (!server) {
    const app = await createApp();
    await app.init();
    server = app.getHttpAdapter().getInstance();
  }
  return server(req, res);
};
