const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./config/swagger');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/error.middleware');
const { nodeEnv } = require('./config/env');

const app = express();

app.use(helmet({ contentSecurityPolicy: false, crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors());
app.use('/api/payments/razorpay/webhook', require('./routes/webhook.routes'));
app.use(express.json());
if (nodeEnv !== 'test') app.use(morgan('dev'));
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, max: 1000 }));

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/api-docs.json', (req, res) => res.json(swaggerSpec));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));
// Audit must be mounted BEFORE the routes: it wraps res.send, which routes call.
app.use('/api', require('./middleware/audit.middleware'));
app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;