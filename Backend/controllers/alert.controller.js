/**
 * Alert controller — proxies to Python AI service at :8100
 */

const aiProxy = require("../services/aiProxy.service");

// GET /api/v1/alerts
async function getAlerts(req, res, next) {
  try {
    const { limit = 20, district_code } = req.query;
    const data = await aiProxy.getAlerts(Number(limit), district_code);
    res.json(data);
  } catch (err) {
    if (err.response) {
      return res.status(err.response.status).json({
        error: "AI service error",
        detail: err.response.data,
      });
    }
    next(err);
  }
}

// GET /api/v1/alerts/index
async function getAlertIndex(req, res, next) {
  try {
    const { limit = 100 } = req.query;
    const data = await aiProxy.getAlertIndex(Number(limit));
    res.json(data);
  } catch (err) {
    if (err.response) {
      return res.status(err.response.status).json({
        error: "AI service error",
        detail: err.response.data,
      });
    }
    next(err);
  }
}

// GET /api/v1/alerts/:id
async function getAlert(req, res, next) {
  try {
    const data = await aiProxy.getAlert(req.params.id);
    res.json(data);
  } catch (err) {
    if (err.response?.status === 404) {
      return res.status(404).json({ error: "Alert not found" });
    }
    if (err.response) {
      return res.status(err.response.status).json({
        error: "AI service error",
        detail: err.response.data,
      });
    }
    next(err);
  }
}

// POST /api/v1/alerts/assess
async function assessAlert(req, res, next) {
  try {
    const data = await aiProxy.assessAlert(req.body);
    res.json(data);
  } catch (err) {
    if (err.response) {
      return res
        .status(err.response.status)
        .json({ error: "Assessment failed", detail: err.response.data });
    }
    next(err);
  }
}

// POST /api/v1/alerts/assess/feed
async function assessFeed(req, res, next) {
  try {
    const data = await aiProxy.assessFeed(req.body);
    res.json(data);
  } catch (err) {
    if (err.response) {
      return res
        .status(err.response.status)
        .json({ error: "Feed assessment failed", detail: err.response.data });
    }
    next(err);
  }
}

module.exports = { getAlerts, getAlertIndex, getAlert, assessAlert, assessFeed };
