// 質問の一覧・詳細・登録・更新・削除
const express = require("express");
const router = express.Router();
const prisma = require("../lib/prisma");
const { CATEGORIES, requireLogin, parseId, text, showError } = require("../lib/helpers");

// フォームの値を取り出して、入力チェックする
function readForm(body) {
  const values = {
    title: text(body.title),
    body: text(body.body),
    authorName: text(body.authorName),
    category: text(body.category),
  };
  let error = null;
  if (!values.title || !values.body) error = "タイトルと内容を入力してください";
  else if (!CATEGORIES.includes(values.category)) error = "カテゴリを選んでください";
  return { values, error };
}

// URL の ID の質問を取得する。無ければ 404
async function loadQuestion(req, res, next) {
  const id = parseId(req.params.id);
  const question = id && (await prisma.question.findUnique({ where: { id } }));
  if (!question) return showError(res, 404, "その質問は存在しません");
  req.question = question;
  next();
}

// 投稿者本人かどうか
function requireOwner(req, res, next) {
  if (req.question.userId !== req.session.user.id) {
    return showError(res, 403, "この操作は質問の投稿者だけができます");
  }
  next();
}

// 一覧・検索・絞り込み・並べ替え
router.get("/", async (req, res) => {
  const q = text(req.query.q);
  const category = text(req.query.category);
  const status = text(req.query.status);
  const sort = text(req.query.sort);

  const where = {};
  if (q) {
    where.OR = [
      { title: { contains: q.replace(/[\\%_]/g, "\\$&"), mode: "insensitive" } },
      { body: { contains: q.replace(/[\\%_]/g, "\\$&"), mode: "insensitive" } },
    ];
  }
  if (CATEGORIES.includes(category)) where.category = category;
  if (status === "solved") where.isSolved = true;
  if (status === "unsolved") where.isSolved = false;

  const orderBy =
    sort === "answers"
      ? [{ answers: { _count: "desc" } }, { createdAt: "desc" }]
      : [{ createdAt: "desc" }];

  const questions = await prisma.question.findMany({
    where,
    orderBy,
    include: { _count: { select: { answers: true } } },
  });
  res.render("index", { questions, q, category, status, sort });
});

// 登録フォーム
router.get("/questions/new", requireLogin, (req, res) => {
  const values = { title: "", body: "", authorName: req.session.user.name, category: CATEGORIES[0] };
  res.render("form", { values, error: null, action: "/questions", heading: "質問を投稿" });
});

// Create: 質問の登録
router.post("/questions", requireLogin, async (req, res) => {
  const { values, error } = readForm(req.body);
  const message = error || (!values.authorName ? "投稿者名を入力してください" : null);
  if (message) {
    return res.status(400).render("form", { values, error: message, action: "/questions", heading: "質問を投稿" });
  }
  const question = await prisma.question.create({
    data: {
      title: values.title,
      body: values.body,
      authorName: values.authorName,
      category: values.category,
      userId: req.session.user.id,
    },
  });
  res.redirect(`/questions/${question.id}`);
});

// 詳細(この質問の回答だけを表示)
router.get("/questions/:id", loadQuestion, async (req, res) => {
  const answers = await prisma.answer.findMany({
    where: { questionId: req.question.id },
    orderBy: [{ isBest: "desc" }, { createdAt: "asc" }],
    include: { likes: true },
  });
  res.render("show", { question: req.question, answers, error: null });
});

// 編集フォーム
router.get("/questions/:id/edit", requireLogin, loadQuestion, requireOwner, (req, res) => {
  res.render("form", {
    values: req.question,
    error: null,
    action: `/questions/${req.question.id}/edit`,
    heading: "質問を編集",
  });
});

// Update: 質問の更新
router.post("/questions/:id/edit", requireLogin, loadQuestion, requireOwner, async (req, res) => {
  const { values, error } = readForm(req.body);
  if (error) {
    values.authorName = req.question.authorName;
    return res.status(400).render("form", {
      values,
      error,
      action: `/questions/${req.question.id}/edit`,
      heading: "質問を編集",
    });
  }
  await prisma.question.update({
    where: { id: req.question.id },
    data: { title: values.title, body: values.body, category: values.category },
  });
  res.redirect(`/questions/${req.question.id}`);
});

// Delete: 質問の削除(回答などは schema の onDelete: Cascade で一緒に消える)
router.post("/questions/:id/delete", requireLogin, loadQuestion, requireOwner, async (req, res) => {
  await prisma.question.delete({ where: { id: req.question.id } });
  res.redirect("/");
});

// 解決状態の切り替え
router.post("/questions/:id/status", requireLogin, loadQuestion, requireOwner, async (req, res) => {
  await prisma.question.update({
    where: { id: req.question.id },
    data: { isSolved: req.body.isSolved === "true" },
  });
  res.redirect(`/questions/${req.question.id}`);
});

// ベストアンサーの選択
router.post("/questions/:id/best", requireLogin, loadQuestion, requireOwner, async (req, res) => {
  const answerId = parseId(req.body.answerId);
  const answer =
    answerId && (await prisma.answer.findFirst({ where: { id: answerId, questionId: req.question.id } }));
  if (!answer) return showError(res, 404, "その回答は存在しません");

  // 他の回答の印を外してから、選んだ回答に付ける
  await prisma.$transaction([
    prisma.answer.updateMany({ where: { questionId: req.question.id }, data: { isBest: false } }),
    prisma.answer.update({ where: { id: answer.id }, data: { isBest: true } }),
  ]);
  res.redirect(`/questions/${req.question.id}`);
});

module.exports = router;
