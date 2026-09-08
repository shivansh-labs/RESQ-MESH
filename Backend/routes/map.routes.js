const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/map.controller");

router.post("/route/safe", ctrl.safeRoute);
router.get("/elevation", ctrl.getElevation);
router.get("/hazard-zones", ctrl.getHazardZones);
router.get("/offline-pack", ctrl.offlinePack);

module.exports = router;
