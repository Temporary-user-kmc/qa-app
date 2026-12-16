const CATEGORIES = ["授業", "課外活動", "その他"];

// ログインしていなければログイン画面へ
function requireLogin(req, res, next) {
  if (!req.session.user) return res.redirect("/login");
  next();
}

// URL の ID を数値にする。数字でなければ null
function parseId(value) {
  return /^[1-9]\d{0,8}$/.test(value) ? Number(value) : null;
}

// 入力値を前後の空白を除いた文字列にする
function text(value) {
  return typeof value === "string" ? value.replace(/\0/g, "").trim() : "";
}

function showError(res, status, message) {
  return res.status(status).render("error", { message });
}

function formatDate(date) {
  return date.toLocaleString("ja-JP", { timeZone: "Asia/Tokyo" });
}

module.exports = { CATEGORIES, requireLogin, parseId, text, showError, formatDate };
