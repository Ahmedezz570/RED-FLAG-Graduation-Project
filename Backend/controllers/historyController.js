const History = require("../models/History");
const aiService = require("../services/aiService");

const checkMessage = async (req, res) => {
  try {
    const {
      text,
      app_source,
      sender_title,
      is_known_contact,
    } = req.body;

    if (!text) {
      return res.status(400).json({
        success: false,
        message: "Message text is required",
      });
    }

    const result = await aiService.predictMessage({
      text,
      app_source,
      sender_title,
      is_known_contact,
      user_id: req.user.id.toString(),
    });

    const history = await History.create({
      user: req.user.id,
      type: "message",
      input: text,
      source: app_source || "unknown",
      result,
    });

    return res.status(200).json({
      success: true,
      message: "Message analyzed successfully",
      result,
      history_id: history._id,
    });

  } catch (error) {
    console.error("Message analysis error:", error);

    return res.status(500).json({
      success: false,
      message: "Message analysis failed",
    });
  }
};

const checkUrl = async (req, res) => {
  try {
    const { url, source_app } = req.body;

    if (!url) {
      return res.status(400).json({
        success: false,
        message: "URL is required",
      });
    }

    const result = await aiService.checkUrl({
      url,
      source_app,
    });

    const history = await History.create({
      user: req.user.id,
      type: "url",
      input: url,
      source: source_app || "browser",
      result,
    });

    return res.status(200).json({
      success: true,
      message: "URL analyzed successfully",
      result,
      history_id: history._id,
    });

  } catch (error) {
    console.error("URL analysis error:", error);

    return res.status(500).json({
      success: false,
      message: "URL analysis failed",
    });
  }
};

const getUserHistory = async (req, res) => {
  try {
    const history = await History.find({
      user: req.user.id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: history.length,
      history,
    });

  } catch (error) {
    console.error("Get history error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch history",
    });
  }
};

module.exports = {
  checkMessage,
  checkUrl,
  getUserHistory,
};