const express = require('express');
const router = express.Router();
const procurementController = require('../controllers/procurementController');
const { authenticate, authorizeRoles } = require('../middlewares/authMiddleware');

// Semua rute procurement wajib terautentikasi
router.use(authenticate);

// GET /api/procurement/supplier - Ambil daftar supplier
router.get('/supplier', authorizeRoles('MANAGER', 'PROCUREMENT'), procurementController.getAllSuppliers);

// POST /api/procurement/supplier - Tambah supplier baru
router.post('/supplier', authorizeRoles('MANAGER', 'PROCUREMENT'), procurementController.tambahSupplier);

// GET /api/procurement/po - Ambil semua daftar PO (Finance juga membaca untuk persetujuan)
router.get('/po', authorizeRoles('MANAGER', 'PROCUREMENT', 'FINANCE'), procurementController.getAllPO);

// POST /api/procurement/po - Buat PO pengajuan ke Finance
router.post('/po', authorizeRoles('MANAGER', 'PROCUREMENT'), procurementController.buatPO);

// PATCH /api/procurement/po/:id/ajukan-finance - Ajukan PO berstatus DRAFT ke Finance
router.patch('/po/:id/ajukan-finance', authorizeRoles('MANAGER', 'PROCUREMENT'), procurementController.ajukanKeFinance);

// PATCH /api/procurement/po/:id/konfirmasi - Konfirmasi status PO (DRAFT/PENDING -> CONFIRMED)
router.patch('/po/:id/konfirmasi', authorizeRoles('MANAGER', 'FINANCE', 'PROCUREMENT'), procurementController.konfirmasiPO);

// POST /api/procurement/terima-barang - Terima barang (Goods Receipt) & kalkulasi ulang HPP
router.post('/terima-barang', authorizeRoles('MANAGER', 'PROCUREMENT'), procurementController.terimaBarang);

module.exports = router;
