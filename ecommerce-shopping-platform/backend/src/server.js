const app = require('./app');
const connectDB = require('./config/db');
const { port } = require('./config/env');

connectDB().then(() => {
  app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
    console.log(`Swagger docs: http://localhost:${port}/api-docs`);
  });
});