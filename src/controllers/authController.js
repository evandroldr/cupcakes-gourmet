const bcrypt = require('bcryptjs');
const Usuario = require('../models/usuarioModel');

exports.formLogin = function (req, res) {
  res.render('login', { titulo: 'Entrar', email: '', erro: '' });
};

exports.login = async function (req, res) {
  const email = (req.body.email || '').trim().toLowerCase();
  const senha = req.body.senha || '';
  const usuario = await Usuario.buscarPorEmail(email);

  if (!usuario || !usuario.ativo || !(await bcrypt.compare(senha, usuario.senha))) {
    return res.status(401).render('login', { titulo: 'Entrar', email: email, erro: 'E-mail ou senha inválidos.' });
  }

  req.session.usuario = { id: usuario.id, nome: usuario.nome, perfil: usuario.perfil };

  if (usuario.perfil === 'admin') {
    return res.redirect('/admin/pedidos');
  }
  res.redirect('/');
};

exports.formCadastro = function (req, res) {
  res.render('cadastro', { titulo: 'Criar conta', dados: {}, erros: {} });
};

exports.cadastrar = async function (req, res) {
  const dados = {
    nome: (req.body.nome || '').trim(),
    email: (req.body.email || '').trim().toLowerCase(),
    telefone: (req.body.telefone || '').trim(),
    senha: req.body.senha || '',
    confirmacao: req.body.confirmacao || ''
  };
  const erros = {};
  let temErro = false;

  if (dados.nome === '') {
    erros.nome = 'Preencha este campo.';
    temErro = true;
  }
  if (dados.email === '') {
    erros.email = 'Preencha este campo.';
    temErro = true;
  } else if (!dados.email.includes('@')) {
    erros.email = 'Informe um e-mail válido.';
    temErro = true;
  } else if (await Usuario.buscarPorEmail(dados.email)) {
    erros.email = 'Este e-mail já está cadastrado.';
    temErro = true;
  }
  if (dados.telefone === '') {
    erros.telefone = 'Preencha este campo.';
    temErro = true;
  }
  if (dados.senha.length < 6) {
    erros.senha = 'A senha deve ter no mínimo 6 caracteres.';
    temErro = true;
  }
  if (dados.senha !== dados.confirmacao) {
    erros.confirmacao = 'As senhas não conferem.';
    temErro = true;
  }

  if (temErro) {
    return res.status(400).render('cadastro', { titulo: 'Criar conta', dados: dados, erros: erros });
  }

  const senhaCriptografada = await bcrypt.hash(dados.senha, 10);
  const id = await Usuario.criar({
    nome: dados.nome,
    email: dados.email,
    telefone: dados.telefone,
    senha: senhaCriptografada
  });

  req.session.usuario = { id: id, nome: dados.nome, perfil: 'cliente' };
  req.session.mensagem = { tipo: 'success', texto: 'Conta criada com sucesso. Bem-vindo!' };
  res.redirect('/');
};

exports.logout = function (req, res) {
  req.session = null;
  res.redirect('/');
};
