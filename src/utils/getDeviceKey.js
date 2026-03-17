// src/utils/getDeviceKey.js

const getDeviceKey = (req) => {
  // Get real IP (works on Render/Heroku with trust proxy enabled)
  const forwarded = req.headers["x-forwarded-for"];
  const ip = forwarded
    ? forwarded.split(",")[0].trim()
    : req.socket?.remoteAddress || req.ip || "unknown";

  // User-Agent handles same-WiFi/NAT collision (two phones same IP)
  const ua = req.headers["user-agent"] || "unknown-agent";

  // Combine IP + UA as the unique device fingerprint
  return `${ip}::${ua}`;
};

module.exports = getDeviceKey;