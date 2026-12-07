const Produto = require('../models/produtoModel');

exports.montarItens = async function (carrinho) {
  const ids = [];
  for (const item of carrinho) {
    ids.push(item.id);
  }

  const produtos = await Produto.buscarPorIds(ids);
  const itens = [];
  let total = 0;

  for (const item of carrinho) {
    const produto = produtos.find(function (p) {
      return p.id === item.id;
    });

    if (produto) {
      produto.quantidade = item.quantidade;
      produto.subtotal = produto.preco * item.quantidade;
      itens.push(produto);
      total = total + produto.subtotal;
    }
  }

  return { itens: itens, total: total };
};
