require("dotenv").config();
const mongoose = require("mongoose");

(async () => {
  await mongoose.connect(process.env.MONGO_URI); // غيّر الاسم لو المتغير عندك مختلف
  const result = await mongoose.connection
    .collection("users")
    .updateMany(
      { profileImage: { $type: "string" } },
      { $set: { profileImage: { url: "", public_id: "" } } }
    );
  console.log("Fixed users:", result.modifiedCount);
  await mongoose.disconnect();
})();