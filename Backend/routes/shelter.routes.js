const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/shelter.controller");

router.get("/nearby", ctrl.nearbyShelters);
router.get("/", ctrl.listShelters);
router.get("/:id", ctrl.getShelter);

module.exports = router;
