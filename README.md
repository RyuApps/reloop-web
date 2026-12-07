# reloop-web
不要になったアイテムの無償譲渡・物々交換を通じて、地域内でのリユースを促進するWebアプリケーション「ReLoop」のフロントエンド。

## 解決したい課題

引っ越しや買い替えで不要になった品物は、処分に費用や手間がかかることがあります。フリマサービスで売る場合も、価格設定や梱包、発送が必要です。ReLoop は無償譲渡と物々交換を通じて、まだ使える品物を必要とする人に手軽に届けることを目指します。

## 主な機能

- ユーザー登録・認証、プロフィール管理
- アイテムの出品・編集・取り消し、検索・絞り込み、お気に入り登録
- 無償譲渡・物々交換の申請、承認・拒否
- メッセージの送受信、受け渡し日時・場所の調整
- 取引状況・履歴の管理、取引などのお知らせ
- プライバシーポリシー・利用規約の閲覧

## フロントエンド技術

| 用途 | ツールとバージョン |
| --- | --- |
| フレームワーク | Vue 3.2.30 |
| ビルド | Vue CLI 4.5.19、Webpack 4.46.0 |
| ルーティング | Vue Router 4.1.5 |
| 状態管理 | Vuex 4.0.2 |
| UI | Bootstrap 5.2.3 |
| パッケージ管理 | Yarn 1.22.22 |
| CI 環境 | Node.js 20 |

---

## 開発環境構築

### 前提条件

- Node.js 20
- Yarn 1.22.22

### セットアップ

```bash
git clone https://github.com/RyuApps/reloop-web.git
cd reloop-web
yarn install --frozen-lockfile --ignore-engines
```

一部の間接依存関係が Node.js 20 を対応バージョンとして宣言していないため、インストール時に `--ignore-engines` を指定します。

### 環境変数の設定

```bash
cp .env.example .env.local
```

| 変数名 | 説明 |
| --- | --- |
| VUE_APP_API_BASE_URL | バックエンド API の接続先 |

### 開発サーバーの起動

```bash
yarn serve
```

### プロダクションビルド

```bash
yarn build
```

### 関連リポジトリ

- [バックエンド（reloop-api）](https://github.com/RyuApps/reloop-api)

## ディレクトリ構成

ルートに対応する画面は `src/views/`、業務ごとのコンポーネントと状態は `src/features/` に置きます。HTTP クライアントと各エンドポイントの呼び出しは `src/api/` にまとめます。機能をまたいで使う UI コンポーネント、Composable、補助関数はそれぞれ `components/`、`composables/`、`utils/` に置きます。

```text
reloop-web/
├── design/branding/             # ロゴのデザイン案
├── public/                      # HTML と favicon
├── src/
│   ├── api/                     # HTTP クライアントと API 呼び出し
│   ├── assets/images/           # 画面で使用する画像
│   ├── components/              # 機能をまたいで使う UI
│   ├── composables/             # 機能をまたいで使う Composable
│   ├── features/
│   │   ├── auth/
│   │   ├── help/
│   │   ├── item/
│   │   │   └── map/             # 地図の表示、地図内カード、サンプルデータ
│   │   ├── legal/
│   │   ├── message/
│   │   ├── notification/
│   │   ├── transaction/
│   │   └── user/
│   ├── layouts/                 # 共通レイアウトとサイドバー
│   ├── router/                  # ルート定義とエラー画面への遷移
│   ├── stores/                  # Vuex ストアの組み立て
│   ├── styles/                  # 全体で使うスタイル
│   ├── utils/                   # 共通の補助関数
│   ├── views/                   # ルートに対応する画面
│   ├── App.vue
│   └── main.js
├── .env.example
├── AGENTS.md
├── package.json
├── yarn.lock
└── README.md
```

## Git 運用

機能や修正ごとにコミットし、Conventional Commits を参考に接頭辞を使い分けます。

- `feat` — 新機能の追加
- `fix` — 不具合の修正
- `refactor` — リファクタリング
- `style` — スタイル・表示に関する変更
- `docs` — ドキュメントの変更
- `test` — テストの追加・修正
- `chore` — 設定・依存関係などの変更
- `ci` — CI関連の変更

---

## アプリ画面

![ReLoop のアプリ画面](https://pub-34bffbfe0991467ca4ae6cf5fea8989d.r2.dev/review/2026120803313.png)

## システム構成図

![ReLoop システム構成図](https://pub-34bffbfe0991467ca4ae6cf5fea8989d.r2.dev/review/20261207234908.png)

## 取引フロー図

![無償譲渡・直接手渡しの取引フロー](https://pub-34bffbfe0991467ca4ae6cf5fea8989d.r2.dev/review/20261207234957.png)

![物々交換・直接手渡しの取引フロー](https://pub-34bffbfe0991467ca4ae6cf5fea8989d.r2.dev/review/20261207235018.png)

![無償譲渡・配送の取引フロー](https://pub-34bffbfe0991467ca4ae6cf5fea8989d.r2.dev/review/20261207235038.png)

![物々交換・配送の取引フロー](https://pub-34bffbfe0991467ca4ae6cf5fea8989d.r2.dev/review/20261207235117.png)
