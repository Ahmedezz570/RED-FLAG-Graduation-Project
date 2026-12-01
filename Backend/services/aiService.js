const axios = require("axios");

const AI_MODEL_URL = process.env.AI_MODEL_URL;
const AI_API_KEY = process.env.AI_API_KEY;
console.log("AI_API_KEY loaded:", !!AI_API_KEY);
console.log("AI_API_KEY is placeholder:", AI_API_KEY === "REDFLAG_API_KEY");
const aiClient = axios.create({
  baseURL: AI_MODEL_URL,
  headers: {
  "X-API-Key": process.env.AI_API_KEY
},
  timeout: 30000,
});

const predictMessage = async (data) => {
  const response = await aiClient.post("/predict", data);
  return response.data;
};

const checkUrl = async (data) => {
  const response = await aiClient.post("/check-url", data);
  return response.data;
};

module.exports = {
  predictMessage,
  checkUrl,
};