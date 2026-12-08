const History = require("../models/History");
const aiService = require("../services/aiService");

const checkMessage = async (req, res) => {
  try {
    const {
      text,
      app_source,
      sender_title,
      is_known_contact,
      notification_id,
    } = req.body;

    if (!text) {
      return res.status(400).json({
        success: false,
        message: "Message text is required",
      });
    }

    if (notification_id !== undefined &&
        (typeof notification_id !== "string" || !/^[a-f0-9]{64}$/.test(notification_id))) {
      return res.status(400).json({ success: false, message: "Invalid notification ID" });
    }

    const notification = notification_id === undefined ? null : {
      user: req.user.id,
      notificationId: notification_id,
    };
    let history = notification && await History.findOne(notification);

    if (!history) {
      const result = await aiService.predictMessage({
        text,
        app_source,
        sender_title,
        is_known_contact,
        user_id: req.user.id.toString(),
      });

      const entry = {
        user: req.user.id,
        type: "message",
        input: text,
        source: app_source || "unknown",
        result,
        ...(notification && { notificationId: notification_id }),
      };

      if (notification) {
        try {
          history = await History.findOneAndUpdate(notification, { $setOnInsert: entry }, {
            upsert: true,
            new: true,
          });
        } catch (error) {
          if (error.code !== 11000) throw error;
          history = await History.findOne(notification);
        }
      } else {
        history = await History.create(entry);
      }
    }

    return res.status(200).json({
      success: true,
      message: "Message analyzed successfully",
      result: history.result,
      history_id: history._id,
    });

  } catch (error) {
    console.error("Message analysis error:", error.code || error.name, error.response?.status);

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
    console.error("URL analysis error:", error.code || error.name, error.response?.status);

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
