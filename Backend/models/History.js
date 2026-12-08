
const mongoose = require("mongoose");

const historySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    type: {
      type: String,
      enum: ["message", "url"],
      required: true,
    },

    input: {
      type: String,
      required: true,
    },

    source: {
      type: String,
      default: "unknown",
    },

    notificationId: String,

    result: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

historySchema.index({ user: 1, notificationId: 1 }, {
  unique: true,
  partialFilterExpression: { notificationId: { $type: "string" } },
});

module.exports = mongoose.model("History", historySchema);
