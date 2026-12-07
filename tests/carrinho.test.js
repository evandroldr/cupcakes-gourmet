const request = require('supertest');

jest.mock('../src/models/produtoModel');
const Produto = require('../src/models/produtoModel');
const app = require('../src/app');

const chocolate = { id: 1, nome: 'Chocolate Belga', preco: 12.9, estoque: 5, descricao: 'x', ingredientes: 'x' };

beforeEach(function () {
  jest.resetAllMocks();
  Produto.buscarPorId.mockResolvedValue(chocolate);
  Produto.buscarPorIds.mockResolvedValue([chocolate]);
});

test('adiciona produto e mostra o total', async function () {
  const navegador = request.agent(app);

  await navegador.post('/carrinho/adicionar').type('form').send({ produtoId: 1, quantidade: 2 });
  const res = await navegador.get('/carrinho');

  expect(res.text).toContain('Chocolate Belga');
  expect(res.text).toContain('25,80');
});

test('não deixa passar do estoque', async function () {
  const navegador = request.agent(app);

  await navegador.post('/carrinho/adicionar').type('form').send({ produtoId: 1, quantidade: 6 });
  const res = await navegador.get('/produtos/1');

  expect(res.text).toContain('Quantidade indisponível. Restam 5 unidades.');
});

test('remove o produto do carrinho', async function () {
  const navegador = request.agent(app);

  await navegador.post('/carrinho/adicionar').type('form').send({ produtoId: 1, quantidade: 1 });
  await navegador.post('/carrinho/remover').type('form').send({ produtoId: 1 });
  const res = await navegador.get('/carrinho');

  expect(res.text).toContain('Seu carrinho está vazio.');
});
