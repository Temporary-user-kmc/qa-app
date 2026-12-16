// 回答の登録・削除・いいね
const express = require("express");
const router = express.Router();
const prisma = require("../lib/prisma");
const { requireLogin, parseId, text, showError } = require("../lib/helpers");

async function loadAnswer(req, res, next) {
  const id = parseId(req.params.id);
  const answer = id && (await prisma.answer.findUnique({ where: { id } }));
  if (!answer) return showError(res, 404, "その回答は存在しません");
  req.answer = answer;
  next();
}

router.post("/questions/:id/answers", requireLogin, async (req, res) => {
  const id = parseId(req.params.id);
  const question = id && (await prisma.question.findUnique({ where: { id } }));
  if (!question) return showError(res, 404, "その質問は存在しません");

  const body = text(req.body.body);
  const authorName = text(req.body.authorName);
  if (!body || !authorName) {
    const answers = await prisma.answer.findMany({
      where: { questionId: id },
      orderBy: [{ isBest: "desc" }, { createdAt: "asc" }],
      include: { likes: true },
    });
    return res.status(400).render("show", { question, answers, error: "回答者名と回答内容を入力してください" });
  }

  const answer = await prisma.answer.create({
    data: { body, authorName, questionId: id, userId: req.session.user.id },
  });

  // 自分以外が回答したら、質問者に通知する
  if (question.userId !== req.session.user.id) {
    await prisma.notification.create({
      data: { userId: question.userId, questionId: id, answerId: answer.id },
    });
  }
  res.redirect(`/questions/${id}`);
});

router.post("/answers/:id/delete", requireLogin, loadAnswer, async (req, res) => {
  if (req.answer.userId !== req.session.user.id) {
    return showError(res, 403, "自分の回答だけを削除できます");
  }
  await prisma.answer.delete({ where: { id: req.answer.id } });
  res.redirect(`/questions/${req.answer.questionId}`);
});

// いいねを付ける・取り消す
router.post("/answers/:id/like", requireLogin, loadAnswer, async (req, res) => {
  const key = { userId: req.session.user.id, answerId: req.answer.id };
  const removed = await prisma.like.deleteMany({ where: key });
  if (removed.count === 0) {
    await prisma.like.createMany({ data: [key], skipDuplicates: true });
  }
  res.redirect(`/questions/${req.answer.questionId}`);
});

module.exports = router;
