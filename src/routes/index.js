const express = require('express');
const auth = require('../middlewares/auth');
const homeController = require('../controllers/homeController');
const produtoController = require('../controllers/produtoController');
const authController = require('../controllers/authController');
const carrinhoController = require('../controllers/carrinhoController');
const checkoutController = require('../controllers/checkoutController');
const pedidoController = require('../controllers/pedidoController');
const adminController = require('../controllers/adminController');

const router = express.Router();

router.get('/', homeController.index);
router.get('/produtos/:id', produtoController.detalhes);

router.get('/login', authController.formLogin);
router.post('/login', authController.login);
router.get('/cadastro', authController.formCadastro);
router.post('/cadastro', authController.cadastrar);
router.post('/logout', authController.logout);

router.get('/carrinho', carrinhoController.ver);
router.post('/carrinho/adicionar', carrinhoController.adicionar);
router.post('/carrinho/atualizar', carrinhoController.atualizar);
router.post('/carrinho/remover', carrinhoController.remover);

router.get('/checkout', auth.exigirLogin, checkoutController.entrega);
router.post('/checkout', auth.exigirLogin, checkoutController.salvarEntrega);
router.get('/checkout/pagamento', auth.exigirLogin, checkoutController.pagamento);
router.post('/pedidos', auth.exigirLogin, checkoutController.confirmar);
router.get('/pedidos', auth.exigirLogin, pedidoController.listar);
router.get('/pedidos/:id', auth.exigirLogin, pedidoController.detalhes);

router.get('/admin/pedidos', auth.exigirAdmin, adminController.pedidos);
router.get('/admin/pedidos/:id', auth.exigirAdmin, adminController.pedido);
router.post('/admin/pedidos/:id/status', auth.exigirAdmin, adminController.alterarStatus);
router.get('/admin/produtos', auth.exigirAdmin, adminController.produtos);
router.get('/admin/produtos/novo', auth.exigirAdmin, adminController.novoProduto);
router.post('/admin/produtos', auth.exigirAdmin, adminController.criarProduto);
router.get('/admin/produtos/:id/editar', auth.exigirAdmin, adminController.editarProduto);
router.post('/admin/produtos/:id', auth.exigirAdmin, adminController.atualizarProduto);
router.get('/admin/estoque', auth.exigirAdmin, adminController.estoque);
router.post('/admin/estoque/:id', auth.exigirAdmin, adminController.ajustarEstoque);

module.exports = router;
