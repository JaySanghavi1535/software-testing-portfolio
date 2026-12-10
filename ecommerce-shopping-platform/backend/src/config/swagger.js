const swaggerJsdoc = require('swagger-jsdoc');
const path = require('path');
const { port } = require('./env');

const routesGlob = path.join(__dirname, '../routes/*.js').replace(/\\/g, '/');
console.log('Swagger routes:', routesGlob);

module.exports = swaggerJsdoc({
  definition: {
    openapi: '3.0.0',
    info: { title: 'E-commerce API', version: '1.0.0' },
    servers: [{ url: `http://localhost:${port}/api` }],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
    },
  },
  apis: [routesGlob],
});