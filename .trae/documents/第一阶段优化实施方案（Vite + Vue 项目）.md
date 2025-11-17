## 目标
- 降低首屏体积与加快加载速度
- 解决依赖声明不一致导致的潜在构建/运行风险
- 改善可访问性与错误提示体验
- 为后续测试与增量能力（PWA、国际化）打好基础

## 变更清单
- 依赖声明修复（低成本高收益）
  - 在 `package.json` 中补齐运行时依赖：`vue`、`@heroicons/vue`、`date-fns`
  - 将 `@vitejs/plugin-vue` 置于 `devDependencies`
  - 位置：`c:\Users\K\Desktop\project-management-app\package.json:6-24`
- 构建配置优化
  - `vite.config.js` 增加：
    - `resolve.alias`: 将 `@` 指向 `src`
    - `server.port=5173`、`server.strictPort=true`
    - `build.rollupOptions.output.manualChunks`: 拆分 `vendor`、`heroicons`、`date-fns`
  - 位置：`c:\Users\K\Desktop\project-management-app\vite.config.js:1-6`
- 首屏代码分割
  - 在 `src/App.vue` 对体积较大的次要组件改为异步加载：
    - `AuroraBackgroundDemo`、`TaskModal` 使用 `defineAsyncComponent(() => import(...))`
  - 位置：`c:\Users\K\Desktop\project-management-app\src\App.vue:157-169`
- Tailwind CSS 体积控制
  - 在 `tailwind.config.js` 明确 `content: ['index.html', 'src/**/*.{vue,js,ts}']`
- 可访问性与提示体验
  - 键盘可达性：为交互元素添加 `tabindex="0"`、处理 Enter/Space；为开关型控件加 `aria-pressed`/`aria-expanded`
  - 将 `alert()` 替换为带 `aria-live="polite"` 的轻量 Toast 组件
  - 位置：
    - `c:\Users\K\Desktop\project-management-app\src\components\board\KanbanBoard.vue:21-26`
    - `c:\Users\K\Desktop\project-management-app\src\App.vue:286-302, 312-328, 337-344`
- 测试可维护性
  - 为关键元素添加稳定的 `data-testid`，降低选择器脆弱性
  - 位置：`tests/e2e/*.spec.js` 对应页面元素

## 实施步骤（确认后执行）
1. 更新 `package.json` 依赖并安装：`npm install`
2. 优化 `vite.config.js`：别名、端口、`manualChunks`
3. 在 `App.vue` 引入 `defineAsyncComponent`，对 `AuroraBackgroundDemo`、`TaskModal` 做动态导入与条件渲染
4. 调整 `tailwind.config.js` 的 `content` 范围，确保未使用样式不会进入产物
5. 增强可访问性：为看板/任务的可点击元素增加 `tabindex` 与 `keydown` 处理；为折叠/切换控件加 `aria-*`
6. 实现简易 Toast 组件并替换现有 `alert()` 调用
7. 补充关键元素的 `data-testid`，同步更新 Playwright 选择器

## 验证与度量
- 开发环境：`npm run dev`，访问 `http://localhost:5173/` 验证交互与可访问性（键盘操作、对比度）
- 构建产物：`npm run build`，检查输出 chunk（期望出现独立的 `vendor`、`heroicons`、`date-fns`）与总体体积
- 端到端测试：`npm run test:headed`，确保关键流程稳定；减少或替换 `waitForTimeout` 为显式等待

## 风险与回滚
- 动态导入可能影响少量交互时机：必要时在首屏保留关键组件的同步加载
- 构建拆分需确保 `manualChunks` 不破坏运行时依赖关系：若出现问题，先回退到仅 `alias` 与 `server` 设置
- Toast 替换若影响现有流程，可保留 `alert()` 作为后备路径，逐步迁移

## 后续阶段（确认后可排期）
- 单元测试：引入 `vitest`，为 `src/services/dataService.js` 与 `src/utils/validators.js` 建立 CRUD 与校验用例
- PWA：接入 `vite-plugin-pwa` 与 `manifest.json`，实现基础离线与安装
- 国际化：加入 `vue-i18n`，将现有文案迁移为词条，使用 `dataService.settings.language` 切换

## 交付内容
- 提交修改的配置与代码文件：`package.json`、`vite.config.js`、`tailwind.config.js`、`src/App.vue`、若新增：`src/components/common/Toast.vue`
- 构建产物体积与 chunk 拆分对比说明
- 更新后的 E2E 测试结果报告