/**
 * Predict controller — proxy to Python AI service flood prediction.
 */

const aiProxy = require("../services/aiProxy.service");

// POST /api/v1/predict/flood
async function predictFlood(req, res, next) {
  try {
    const data = await aiProxy.predictFlood(req.body);
    res.json(data);
  } catch (err) {
    if (err.response) {
      return res
        .status(err.response.status)
        .json({ error: "Prediction failed", detail: err.response.data });
    }
    next(err);
  }
}

module.exports = { predictFlood };
