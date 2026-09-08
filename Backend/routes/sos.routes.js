const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/sos.controller");

router.post("/", ctrl.submitSos);
router.get("/", ctrl.listSos);
router.get("/nearby", ctrl.nearbySos);
router.get("/heatmap", ctrl.heatmapSos);
router.get("/:id", ctrl.getSos);
router.patch("/:id/triage", ctrl.updateTriage);

module.exports = router;
