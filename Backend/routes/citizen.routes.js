const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/citizen.controller");

router.post("/register", ctrl.registerOrUpdate);
router.post("/", ctrl.registerOrUpdate);
router.get("/nearby", ctrl.getNearby);
router.get("/", ctrl.listCitizens);
router.get("/:deviceId", ctrl.getProfile);
router.patch("/:deviceId/location", ctrl.updateLocation);
router.patch("/:deviceId/triage", ctrl.updateTriage);

module.exports = router;
