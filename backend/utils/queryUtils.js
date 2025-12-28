const { escapeRegex } = require("./sanitize");

function buildSafeRegex(input) {
  if (!input) return /./i;
  return new RegExp(escapeRegex(input), "i");
}

function isValidMongoQuery(obj) {
  try {
    const s = JSON.stringify(obj);
    // disallow any $ operators in keys
    return !/"\$/.test(s);
  } catch (e) {
    return false;
  }
}

function validateObjectFields(obj, allowedFields = []) {
  if (!obj || typeof obj !== "object") return;
  Object.keys(obj).forEach((k) => {
    if (!allowedFields.includes(k)) {
      throw new Error(`Invalid field: ${k}`);
    }
  });
}

module.exports = { buildSafeRegex, isValidMongoQuery, validateObjectFields };
