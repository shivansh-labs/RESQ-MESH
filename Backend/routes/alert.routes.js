const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/alert.controller");

router.get("/", ctrl.getAlerts);
router.get("/index", ctrl.getAlertIndex);
router.post("/assess", ctrl.assessAlert);
router.post("/assess/feed", ctrl.assessFeed);
router.get("/:id", ctrl.getAlert);

module.exports = router;
