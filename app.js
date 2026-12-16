// このアプリのコードは生成AI(Claude Code)を使って作成した
require("dotenv").config({ quiet: true });
const path = require("path");
const express = require("express");
const session = require("express-session");
const PgSession = require("connect-pg-simple")(session);
const prisma = require("./lib/prisma");
const { CATEGORIES, formatDate, showError } = require("./lib/helpers");

const app = express();
const isProduction = process.env.NODE_ENV === "production";

app.engine("ejs", require("ejs").__express);
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.set("trust proxy", 1);

app.use(express.static(path.join(__dirname, "public")));
app.use(express.urlencoded({ extended: false }));

// セッションは PostgreSQL に保存する
app.use(
  session({
    store: new PgSession({ conString: process.env.DATABASE_URL, tableName: "session" }),
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: "lax", secure: isProduction, maxAge: 1000 * 60 * 60 * 24 },
  })
);

// すべての画面で使う値
app.use(async (req, res, next) => {
  if (!req.body) req.body = {};
  res.locals.user = req.session.user || null;
  res.locals.categories = CATEGORIES;
  res.locals.formatDate = formatDate;
  res.locals.unreadCount = req.session.user
    ? await prisma.notification.count({ where: { userId: req.session.user.id, isRead: false } })
    : 0;
  next();
});

app.use("/", require("./routes/auth"));
app.use("/", require("./routes/questions"));
app.use("/", require("./routes/answers"));
app.use("/notifications", require("./routes/notifications"));

app.use((req, res) => showError(res, 404, "ページが見つかりません"));

app.use((err, req, res, next) => {
  console.error(err);
  res.locals.user ??= null;
  res.locals.unreadCount ??= 0;
  showError(res, 500, "サーバーでエラーが起きました");
});

module.exports = app;
