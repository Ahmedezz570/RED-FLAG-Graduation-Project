const express = require("express");
const app = express();
require("dotenv").config();

const connectDB = require("./config/connectionDB");
const cors = require("cors");

app.use(express.json());
app.use(cors());

app.get("/", (req, res) => {
  res.send("Welcome to the API server for RED FLAG Application");
});

app.use("/api/users", require("./routes/userRoutes"));
app.use("/api/auth", require("./routes/authRoutes"));

const historyRoutes = require("./routes/historyRoutes");
const History = require("./models/History");
app.use("/api/history", historyRoutes);

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    await connectDB();
    await History.init();

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Database connection error:", error.message);
    process.exit(1);
  }
};

startServer();
