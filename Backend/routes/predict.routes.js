const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/predict.controller");

router.post("/flood", ctrl.predictFlood);

module.exports = router;
