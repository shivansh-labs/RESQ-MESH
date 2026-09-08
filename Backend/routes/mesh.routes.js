const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/mesh.controller");

router.post("/ingest", ctrl.ingest);
router.post("/ingest/batch", ctrl.ingestBatch);
router.get("/stats", ctrl.stats);

module.exports = router;
