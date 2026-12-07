const request = require('supertest');

jest.mock('../src/models/produtoModel');
const Produto = require('../src/models/produtoModel');
const app = require('../src/app');

test('mostra os produtos no cardápio', async function () {
  Produto.listarAtivos.mockResolvedValue([
    { id: 1, nome: 'Chocolate Belga', preco: 12.9, estoque: 10 },
    { id: 2, nome: 'Limão Siciliano', preco: 11.9, estoque: 0 }
  ]);

  const res = await request(app).get('/');

  expect(res.statusCode).toBe(200);
  expect(res.text).toContain('Chocolate Belga');
  expect(res.text).toContain('Indisponível');
});

test('mostra mensagem quando a busca não encontra nada', async function () {
  Produto.listarAtivos.mockResolvedValue([]);

  const res = await request(app).get('/?busca=pistache');

  expect(Produto.listarAtivos).toHaveBeenCalledWith('pistache');
  expect(res.text).toContain('Nenhum cupcake encontrado para a busca.');
});

test('mostra os detalhes do produto', async function () {
  Produto.buscarPorId.mockResolvedValue({ id: 1, nome: 'Chocolate Belga', preco: 12.9, estoque: 10, descricao: 'Massa de chocolate', ingredientes: 'Chocolate' });

  const res = await request(app).get('/produtos/1');

  expect(res.statusCode).toBe(200);
  expect(res.text).toContain('Massa de chocolate');
});

test('mostra a página 404 para endereço que não existe', async function () {
  const res = await request(app).get('/pagina-que-nao-existe');

  expect(res.statusCode).toBe(404);
});
