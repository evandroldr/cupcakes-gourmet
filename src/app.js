require('dotenv').config({ quiet: true });

const express = require('express');
const path = require('path');
const cookieSession = require('cookie-session');
const routes = require('./routes');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.locals.moeda = function (valor) {
  return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
};

app.locals.status = {
  recebido: { texto: 'Recebido', cor: 'info' },
  em_preparo: { texto: 'Em preparo', cor: 'warning' },
  pronto: { texto: 'Pronto', cor: 'primary' },
  entregue: { texto: 'Entregue', cor: 'success' },
  cancelado: { texto: 'Cancelado', cor: 'danger' }
};

app.locals.pagamentos = {
  pix: 'Pix',
  cartao: 'Cartão',
  dinheiro: 'Dinheiro'
};

app.use(express.static(path.join(__dirname, '..', 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(cookieSession({
  name: 'sessao',
  keys: [process.env.SESSION_SECRET || 'desenvolvimento'],
  maxAge: 24 * 60 * 60 * 1000
}));

app.use(function (req, res, next) {
  const carrinho = req.session.carrinho || [];
  let quantidade = 0;
  for (const item of carrinho) {
    quantidade = quantidade + item.quantidade;
  }

  res.locals.usuario = req.session.usuario;
  res.locals.mensagem = req.session.mensagem;
  res.locals.qtdCarrinho = quantidade;
  req.session.mensagem = null;
  next();
});

app.use(routes);

app.use(function (req, res) {
  res.status(404).render('404', { titulo: 'Página não encontrada' });
});

app.use(function (err, req, res, next) {
  console.error(err);
  res.status(500).render('erro', { titulo: 'Erro' });
});

if (require.main === module) {
  const porta = process.env.PORT || 3000;
  app.listen(porta, function () {
    console.log('Servidor rodando em http://localhost:' + porta);
  });
}

module.exports = app;
