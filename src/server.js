require('dotenv').config();
const express = require('express');
const cors = require('cors');
const errorHandler = require('./middlewares/errorHandler');
const authRoutes = require('./routes/auth');
const accountRoutes = require('./routes/account');
const clinicalRoutes = require('./routes/clinical');
const publicRoutes = require('./routes/public');

const app = express();

app.use(cors());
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
