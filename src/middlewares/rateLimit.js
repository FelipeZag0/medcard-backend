const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

const QUINZE_MINUTOS = 15 * 60 * 1000;

function limiteDoAmbiente(nome, padrao) {
  const valor = Number(process.env[nome]);
  return Number.isInteger(valor) && valor > 0 ? valor : padrao;
}

function respostaBloqueada(mensagem) {
  return (req, res) => res.status(429).json({ error: mensagem });
}

// Acesso público ao perfil clínico: a senha pública pode ter só 4 dígitos,
// então sem limite ela cai por força bruta. Contamos apenas tentativas que
// falharam, por IP e por slug: quem acerta a senha não gasta tentativa, e um
// atacante não esgota o limite de outros perfis.
const publicProfileLimiter = rateLimit({
  windowMs: QUINZE_MINUTOS,
  limit: limiteDoAmbiente('RATE_LIMIT_PUBLIC', 5),
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => `${ipKeyGenerator(req.ip)}:${req.params.slug}`,
  handler: respostaBloqueada(
    'Muitas tentativas incorretas para este perfil. Tente novamente em 15 minutos.',
  ),
});

// Login: mesma ideia, por IP.
const loginLimiter = rateLimit({
  windowMs: QUINZE_MINUTOS,
  limit: limiteDoAmbiente('RATE_LIMIT_LOGIN', 10),
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: respostaBloqueada('Muitas tentativas de login. Tente novamente em 15 minutos.'),
});

module.exports = { publicProfileLimiter, loginLimiter };
