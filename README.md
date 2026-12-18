<div align="center">
  <a href="https://www.talk915.com/t/BRVjeyYF" target="_blank" rel="noopener noreferrer">
    <img src="./src/assets/talk915-banner.jpg" alt="说客英语外教，真人一对一全网最低价" width="100%" />
  </a>
  <p>
    <a href="https://www.talk915.com/t/BRVjeyYF" target="_blank" rel="noopener noreferrer">
      <strong>说客英语外教，真人一对一全网最低价</strong>
    </a>
  </p>
</div>

# 英语猜词救援（Word Rescue）

> 在线试玩：[https://pengjinlong.github.io/word-rescue/](https://pengjinlong.github.io/word-rescue/)

一款面向英语词汇记忆、听写与语境推导的纯前端互动学习小游戏。基于开源项目 [cholf5/minigames](https://github.com/cholf5/minigames) 中的 `hangman`（猜词救援）重构与深度扩展，保留热气球海拔救援机制，升级为独立可部署的英语学习应用。

## 核心特性

- **4 种英语学习模式**
  - **释义拼词**：展示中文释义、国际音标（IPA）、英英释义与挖空例句，看义拼词。
  - **听音拼词**：隐藏中文释义并自动朗读单词，支持随时重听与 `0.68x` 慢速跟读，专攻听力盲拼。
  - **语境完形**：隐藏中文释义，通过英英释义与挖空英文例句推导目标词，强化语境理解。
  - **错词复习**：答错词自动沉淀到本地错词本；在错词模式中无失误拼对后自动移出并标记为已掌握。
- **双引擎真人语音朗读**
  - 优先播放高清在线真人语音，支持 **美音（en-US）/ 英音（en-GB）** 切换与慢速跟读，单词与完整例句均可点击朗读。
  - 断网或在线音频超时时，自动无缝降级到本地浏览器 `Web Speech API` 发声。
- **分级场景词库**
  - 内置 CEFR **`A2 基础` / `B1 进阶` / `B2 高阶`** 三档难度，覆盖 **日常表达、职场协作、科技数字、出行探索、自然环境** 5 大实用主题。
  - 每条词汇均包含音标、词性、中文释义、英英释义、地道双语例句，答题时自动将例句中的目标词挖空。
- **热气球救援与坠毁反馈**
  - 6 层海拔高度随猜测实时变化：拼对点燃火焰稳住高度，全部拼对升空，机会耗尽触发热气球侧翻坠毁燃烧动画（火焰、浓烟、火星与轻震动效），同时配合 Web Audio API 实时合成音效。
- **纯静态与本地持久化**
  - 无需后端服务，连胜记录、已掌握词汇、错词本与音频偏好自动保存在浏览器 `localStorage` 中。
  - 响应式适配桌面端与移动端，支持 `prefers-reduced-motion` 减少动效偏好。

## 键盘快捷键

| 按键 | 功能 |
| --- | --- |
| `A` - `Z` | 输入字母猜词 |
| `Space` | 重听当前单词发音 |
| `1` | 使用提示（揭开一个未猜出的字母） |
| `Enter` | 回合结束后进入下一单词 |

## 技术栈

- **框架与构建**：[React 19](https://react.dev/)、[TypeScript](https://www.typescriptlang.org/)、[Vite 6](https://vite.dev/)
- **图标与音频**：[Lucide React](https://lucide.dev/)、Web Audio API、HTML5 Audio + Web Speech API
- **测试**：[Vitest](https://vitest.dev/)

## 目录结构

```text
word-rescue/
├── .github/
│   └── workflows/
│       └── deploy.yml          # GitHub Pages 自动测试与部署工作流
├── src/
│   ├── assets/
│   │   └── talk915-banner.jpg  # 侧边栏推广 Banner 图
│   ├── components/
│   │   └── BalloonScene.tsx    # 热气球海拔救援与坠毁燃烧 SVG 场景
│   ├── core/
│   │   ├── engine.ts           # 纯规则状态机（抽词、判定、提示、模式筛选）
│   │   ├── engine.test.ts      # 核心引擎与错词本流转单元测试
│   │   ├── sound.ts            # Web Audio API 合成反馈音效
│   │   ├── speech.ts           # 双引擎英语语音朗读（美/英音 + 慢速 + 离线兜底）
│   │   └── storage.ts          # localStorage 学习进度与错词本持久化
│   ├── data/
│   │   └── words.ts            # 分级英语词库（A2 / B1 / B2）与例句挖空工具
│   ├── App.tsx                 # 主应用界面与交互逻辑
│   ├── main.tsx                # 应用入口
│   ├── styles.css              # 全局样式、主题变量与响应式布局
│   └── vite-env.d.ts           # Vite 静态资源类型声明
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## 本地开发

需要 Node.js 20+ 与 [pnpm](https://pnpm.io/)（也可使用 npm）：

```bash
# 安装依赖
pnpm install

# 启动本地开发服务器（默认端口 5178）
pnpm dev

# 运行单元测试
pnpm test

# TypeScript 类型检查
pnpm typecheck

# 生产环境构建（产物输出至 dist/）
pnpm build

# 本地预览生产构建结果
pnpm preview
```

## 扩展自定义词库

词库定义在 `src/data/words.ts` 的 `WORD_BANK` 数组中，按以下结构追加条目即可自动生效：

```ts
{
  word: 'HORIZON',
  phonetic: '/həˈraɪ.zən/',
  pos: 'n.',
  meaning: '地平线，眼界',
  enHint: 'The distant line where the earth seems to meet the sky.',
  example: 'Orange sunlight slowly rose above the eastern horizon.',
  exampleCn: '橙色的阳光缓缓升出东方地平线。',
  category: 'travel', // 'daily' | 'work' | 'tech' | 'travel' | 'nature'
  level: 'b1',        // 'a2' | 'b1' | 'b2'
}
```

## 部署到 GitHub Pages

项目已内置完整的 GitHub Actions 自动部署配置（`.github/workflows/deploy.yml`），且 `vite.config.ts` 已配置 `base: process.env.BASE_PATH || './'`，可直接兼容任意仓库子路径或自定义域名。

### 1. 在 GitHub 上新建仓库

前往 [GitHub](https://github.com/new) 创建一个空仓库（例如 `word-rescue`），不要勾选初始化 README。

### 2. 初始化并推送代码

在 `word-rescue` 目录内执行：

```bash
git init
git add .
git commit -m "feat: initial commit of word-rescue"
git branch -M main
git remote add origin https://github.com/pengjinlong/word-rescue.git
git push -u origin main
```

### 3. 开启 GitHub Pages

1. 打开仓库页面，进入 **Settings → Pages**。
2. 在 **Build and deployment → Source** 下拉框中选择 **GitHub Actions**。
3. 推送 `main` 分支（或在 **Actions** 页面手动点击 **Deploy to GitHub Pages → Run workflow**）后，工作流会自动执行：
   - `pnpm typecheck`
   - `pnpm test`
   - `pnpm build`
   - 自动发布 `dist/` 到 GitHub Pages
4. 等待约 1 分钟部署完成，即可通过 [https://pengjinlong.github.io/word-rescue/](https://pengjinlong.github.io/word-rescue/) 在线访问。

## 致谢与许可

- 游戏原始机制灵感来源于开源合集 [cholf5/minigames](https://github.com/cholf5/minigames)（MIT License）。
- 本项目采用 MIT 许可证开源。
