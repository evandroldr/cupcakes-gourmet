const Produto = require('../models/produtoModel');
const carrinhoHelper = require('../helpers/carrinho');

exports.ver = async function (req, res) {
  const carrinho = req.session.carrinho || [];
  const resultado = await carrinhoHelper.montarItens(carrinho);

  if (resultado.itens.length !== carrinho.length) {
    const novoCarrinho = [];
    for (const item of resultado.itens) {
      novoCarrinho.push({ id: item.id, quantidade: item.quantidade });
    }
    req.session.carrinho = novoCarrinho;
  }

  res.render('carrinho', { titulo: 'Carrinho', itens: resultado.itens, total: resultado.total });
};

exports.adicionar = async function (req, res) {
  const id = Number(req.body.produtoId);
  const quantidade = Number(req.body.quantidade);
  const produto = await Produto.buscarPorId(id);

  if (!produto) {
    return res.redirect('/');
  }

  if (!quantidade || quantidade < 1) {
    req.session.mensagem = { tipo: 'danger', texto: 'Informe uma quantidade válida.' };
    return res.redirect('/produtos/' + id);
  }

  const carrinho = req.session.carrinho || [];
  const item = carrinho.find(function (i) {
    return i.id === id;
  });

  let novaQuantidade = quantidade;
  if (item) {
    novaQuantidade = item.quantidade + quantidade;
  }

  if (novaQuantidade > produto.estoque) {
    req.session.mensagem = { tipo: 'danger', texto: 'Quantidade indisponível. Restam ' + produto.estoque + ' unidades.' };
    return res.redirect('/produtos/' + id);
  }

  if (item) {
    item.quantidade = novaQuantidade;
  } else {
    carrinho.push({ id: id, quantidade: quantidade });
  }

  req.session.carrinho = carrinho;
  req.session.mensagem = { tipo: 'success', texto: 'Produto adicionado ao carrinho.' };
  res.redirect('/produtos/' + id);
};

exports.atualizar = async function (req, res) {
  const id = Number(req.body.produtoId);
  const quantidade = Number(req.body.quantidade);
  const carrinho = req.session.carrinho || [];
  const item = carrinho.find(function (i) {
    return i.id === id;
  });

  if (!item) {
    return res.redirect('/carrinho');
  }

  const produto = await Produto.buscarPorId(id);

  if (!produto || !quantidade || quantidade < 1 || quantidade > produto.estoque) {
    const restam = produto ? produto.estoque : 0;
    req.session.mensagem = { tipo: 'danger', texto: 'Quantidade indisponível. Restam ' + restam + ' unidades.' };
    return res.redirect('/carrinho');
  }

  item.quantidade = quantidade;
  req.session.carrinho = carrinho;
  req.session.mensagem = { tipo: 'success', texto: 'Carrinho atualizado.' };
  res.redirect('/carrinho');
};

exports.remover = function (req, res) {
  const id = Number(req.body.produtoId);
  const carrinho = req.session.carrinho || [];

  req.session.carrinho = carrinho.filter(function (item) {
    return item.id !== id;
  });
  req.session.mensagem = { tipo: 'success', texto: 'Carrinho atualizado.' };
  res.redirect('/carrinho');
};
