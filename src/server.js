require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const errorHandler = require('./middlewares/errorHandler');
const authRoutes = require('./routes/auth');
const accountRoutes = require('./routes/account');
const clinicalRoutes = require('./routes/clinical');
const publicRoutes = require('./routes/public');

const app = express();

// Atrás de proxy (Render, Railway, Nginx), o IP real do cliente vem no
// X-Forwarded-For. TRUST_PROXY = número de proxies na frente da API.
app.set('trust proxy', Number(process.env.TRUST_PROXY) || 0);

// Só o frontend configurado pode chamar a API pelo navegador.
// FRONTEND_URL aceita várias origens separadas por vírgula.
const allowedOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(helmet());
app.use(cors({ origin: allowedOrigins.length > 0 ? allowedOrigins : false }));
app.use(express.json());

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.use('/auth', authRoutes);
app.use('/account', accountRoutes);
app.use('/clinical-profile', clinicalRoutes);
app.use('/public', publicRoutes);

app.use(errorHandler);

const PORT = process.env.PORT || 3000;

if (require.main === module) {
  app.listen(PORT, () => console.log(`MedCard API rodando na porta ${PORT}`));
}

module.exports = app;
