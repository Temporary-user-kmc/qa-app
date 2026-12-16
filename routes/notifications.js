// 通知の一覧と既読・未読
const express = require("express");
const router = express.Router();
const prisma = require("../lib/prisma");
const { requireLogin, parseId, showError } = require("../lib/helpers");

router.get("/", requireLogin, async (req, res) => {
  const notifications = await prisma.notification.findMany({
    where: { userId: req.session.user.id },
    orderBy: { createdAt: "desc" },
    include: { question: true, answer: true },
  });
  res.render("notifications", { notifications });
});

router.post("/:id", requireLogin, async (req, res) => {
  const id = parseId(req.params.id);
  const result =
    id &&
    (await prisma.notification.updateMany({
      where: { id, userId: req.session.user.id },
      data: { isRead: req.body.isRead === "true" },
    }));
  if (!result || result.count === 0) return showError(res, 404, "その通知は存在しません");
  res.redirect("/notifications");
});

module.exports = router;
