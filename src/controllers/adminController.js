const Pedido = require('../models/pedidoModel');
const Produto = require('../models/produtoModel');

const proximoStatus = {
  recebido: 'em_preparo',
  em_preparo: 'pronto',
  pronto: 'entregue'
};

exports.pedidos = async function (req, res) {
  const filtro = req.query.status || '';
  const pedidos = await Pedido.listarTodos(filtro);
  res.render('admin/pedidos', { titulo: 'Pedidos', pedidos: pedidos, filtro: filtro });
};

exports.pedido = async function (req, res, next) {
  const pedido = await Pedido.buscarPorId(req.params.id);

  if (!pedido) {
    return next();
  }

  res.render('admin/pedido', { titulo: 'Pedido nº ' + pedido.id, pedido: pedido, proximo: proximoStatus[pedido.status] });
};

exports.alterarStatus = async function (req, res, next) {
  const pedido = await Pedido.buscarPorId(req.params.id);

  if (!pedido) {
    return next();
  }

  const novo = req.body.status;
  let permitido = false;

  if (novo === proximoStatus[pedido.status]) {
    permitido = true;
  }
  if (novo === 'cancelado' && pedido.status !== 'entregue' && pedido.status !== 'cancelado') {
    permitido = true;
  }

  if (!permitido) {
    req.session.mensagem = { tipo: 'danger', texto: 'Mudança de status não permitida.' };
    return res.redirect('/admin/pedidos/' + pedido.id);
  }

  await Pedido.alterarStatus(pedido.id, novo, req.session.usuario.id);
  req.session.mensagem = { tipo: 'success', texto: 'Status do pedido atualizado.' };
  res.redirect('/admin/pedidos/' + pedido.id);
};

exports.produtos = async function (req, res) {
  const produtos = await Produto.listarTodos();
  res.render('admin/produtos', { titulo: 'Produtos', produtos: produtos });
};

function lerProduto(body) {
  return {
    nome: (body.nome || '').trim(),
    descricao: (body.descricao || '').trim(),
    ingredientes: (body.ingredientes || '').trim(),
    alergenicos: (body.alergenicos || '').trim(),
    imagem_url: (body.imagem_url || '').trim(),
    preco: Number(String(body.preco || '').replace(',', '.')),
    estoque: Number(body.estoque),
    ativo: body.ativo === 'on'
  };
}

function validarProduto(produto, novo) {
  const erros = {};

  if (produto.nome === '') {
    erros.nome = 'Preencha este campo.';
  }
  if (produto.descricao === '') {
    erros.descricao = 'Preencha este campo.';
  }
  if (produto.ingredientes === '') {
    erros.ingredientes = 'Preencha este campo.';
  }
  if (!(produto.preco > 0)) {
    erros.preco = 'O preço deve ser maior que zero.';
  }
  if (novo && (!Number.isInteger(produto.estoque) || produto.estoque < 0)) {
    erros.estoque = 'A quantidade não pode ser negativa.';
  }

  return erros;
}

exports.novoProduto = function (req, res) {
  res.render('admin/produto-form', {
    titulo: 'Novo produto',
    valores: { ativo: true, estoque: 0 },
    erros: {},
    acao: '/admin/produtos',
    novo: true
  });
};

exports.criarProduto = async function (req, res) {
  const produto = lerProduto(req.body);
  const erros = validarProduto(produto, true);

  if (Object.keys(erros).length > 0) {
    req.body.ativo = produto.ativo;
    return res.status(400).render('admin/produto-form', {
      titulo: 'Novo produto',
      valores: req.body,
      erros: erros,
      acao: '/admin/produtos',
      novo: true
    });
  }

  await Produto.criar(produto);
  req.session.mensagem = { tipo: 'success', texto: 'Produto salvo com sucesso.' };
  res.redirect('/admin/produtos');
};

exports.editarProduto = async function (req, res, next) {
  const produto = await Produto.buscarQualquer(req.params.id);

  if (!produto) {
    return next();
  }

  res.render('admin/produto-form', {
    titulo: 'Editar produto',
    valores: produto,
    erros: {},
    acao: '/admin/produtos/' + produto.id,
    novo: false
  });
};

exports.atualizarProduto = async function (req, res, next) {
  const existente = await Produto.buscarQualquer(req.params.id);

  if (!existente) {
    return next();
  }

  const produto = lerProduto(req.body);
  const erros = validarProduto(produto, false);

  if (Object.keys(erros).length > 0) {
    req.body.ativo = produto.ativo;
    return res.status(400).render('admin/produto-form', {
      titulo: 'Editar produto',
      valores: req.body,
      erros: erros,
      acao: '/admin/produtos/' + existente.id,
      novo: false
    });
  }

  await Produto.atualizar(existente.id, produto);
  req.session.mensagem = { tipo: 'success', texto: 'Produto salvo com sucesso.' };
  res.redirect('/admin/produtos');
};

exports.estoque = async function (req, res) {
  const produtos = await Produto.listarTodos();
  const movimentacoes = await Produto.listarMovimentacoes();
  res.render('admin/estoque', { titulo: 'Estoque', produtos: produtos, movimentacoes: movimentacoes });
};

exports.ajustarEstoque = async function (req, res, next) {
  const produto = await Produto.buscarQualquer(req.params.id);

  if (!produto) {
    return next();
  }

  const texto = (req.body.quantidade || '').trim();
  const quantidade = Number(texto);
  const justificativa = (req.body.justificativa || '').trim();

  if (texto === '' || !Number.isInteger(quantidade) || quantidade < 0) {
    req.session.mensagem = { tipo: 'danger', texto: 'A quantidade não pode ser negativa.' };
    return res.redirect('/admin/estoque');
  }
  if (justificativa === '') {
    req.session.mensagem = { tipo: 'danger', texto: 'Informe a justificativa do ajuste.' };
    return res.redirect('/admin/estoque');
  }

  await Produto.ajustarEstoque(produto, quantidade, justificativa, req.session.usuario.id);
  req.session.mensagem = { tipo: 'success', texto: 'Estoque atualizado.' };
  res.redirect('/admin/estoque');
};
