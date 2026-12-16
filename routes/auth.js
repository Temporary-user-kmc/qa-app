// ユーザー登録・ログイン・ログアウト
const express = require("express");
const bcrypt = require("bcryptjs");
const router = express.Router();
const prisma = require("../lib/prisma");
const { text } = require("../lib/helpers");

function startSession(req, res, next, user) {
  req.session.regenerate((err) => {
    if (err) return next(err);
    req.session.user = { id: user.id, name: user.name };
    req.session.save((saveErr) => (saveErr ? next(saveErr) : res.redirect("/")));
  });
}

router.get("/register", (req, res) => res.render("register", { error: null }));

router.post("/register", async (req, res, next) => {
  const loginId = text(req.body.loginId);
  const name = text(req.body.name);
  const password = typeof req.body.password === "string" ? req.body.password : "";
  const fail = (error) => res.status(400).render("register", { error });

  if (!loginId || !name || password.length < 8) {
    return fail("すべて入力してください(パスワードは8文字以上)");
  }
  if (await prisma.user.findUnique({ where: { loginId } })) {
    return fail("そのログインIDは使われています");
  }
  // パスワードはハッシュ化して保存する
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({ data: { loginId, name, passwordHash } });
  startSession(req, res, next, user);
});

router.get("/login", (req, res) => res.render("login", { error: null }));

router.post("/login", async (req, res, next) => {
  const loginId = text(req.body.loginId);
  const password = typeof req.body.password === "string" ? req.body.password : "";
  const user = loginId && (await prisma.user.findUnique({ where: { loginId } }));
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).render("login", { error: "ログインIDかパスワードが違います" });
  }
  startSession(req, res, next, user);
});

router.post("/logout", (req, res, next) => {
  req.session.destroy((err) => (err ? next(err) : res.redirect("/")));
});

module.exports = router;
