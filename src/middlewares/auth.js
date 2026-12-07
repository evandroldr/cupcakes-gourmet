exports.exigirLogin = function (req, res, next) {
  if (!req.session.usuario) {
    req.session.mensagem = { tipo: 'warning', texto: 'Faça login para continuar.' };
    return res.redirect('/login');
  }
  next();
};

exports.exigirAdmin = function (req, res, next) {
  if (!req.session.usuario) {
    req.session.mensagem = { tipo: 'warning', texto: 'Faça login para continuar.' };
    return res.redirect('/login');
  }
  if (req.session.usuario.perfil !== 'admin') {
    req.session.mensagem = { tipo: 'danger', texto: 'Acesso restrito ao administrador.' };
    return res.redirect('/');
  }
  next();
};
