const express = require('express');
const router = express.Router();

const plans = [
  { id: 1, name: 'Monthly', price: 30, months: 1 },
  { id: 2, name: 'Quarterly', price: 80, months: 3 },
  { id: 3, name: 'Yearly', price: 280, months: 12 }
];

router.get('/', (req, res) => res.json(plans));

module.exports = router;