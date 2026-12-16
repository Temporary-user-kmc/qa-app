# 授業質問・解決Q&Aサイト

Web Programming I 3Q最終課題。Node.js / Express / EJS / Prisma / PostgreSQL。

公開先: https://qa-app-liard.vercel.app

閲覧と検索はログインなしでできます。投稿・回答は「ユーザー登録」から登録してください。

## 機能
- 質問の投稿・一覧・詳細・編集・削除(削除前に確認、回答も一緒に削除)
- 回答の投稿・削除
- キーワード検索、カテゴリ・解決状態の絞り込み、新しい順・回答が多い順
- ユーザー登録・ログイン(セッション、パスワードはハッシュ化)
- 投稿者ごとの権限、ベストアンサー、いいね、通知(既読・未読)、解決状態

## ファイル
| 場所 | 内容 |
|---|---|
| `routes/questions.js` | 質問の一覧・登録(Create)・更新(Update)・削除(Delete) |
| `routes/answers.js` | 回答と、いいね |
| `routes/auth.js` | 登録・ログイン |
| `routes/notifications.js` | 通知 |
| `prisma/schema.prisma` | 表の定義 |
| `views/` | 画面(EJS) |

## ローカルで動かす
`.env.example` を参考に `.env` を作り、次を実行する。

```sh
npm install
npx prisma migrate deploy
npm start
```

## AIの利用
コード(ルート、画面、DB定義、CSS)とこの README は、生成AI の Claude Code(Claude Sonnet 5.5)で生成した(2026年12月)。
課題PDFの内容をもとに、基本機能と発展機能の実装を指示した。
