import { test, expect } from '@playwright/test'
import {
  waitForPageLoad,
  waitAndClick,
  setTestData,
  getTestData,
  verifyTaskExists,
  clearAllTasks,
  createTestTaskData
} from '../support/test-helpers.js'
import { PROJECT_TEST_DATA } from '../fixtures/test-data.js'

test.describe('数据持久化测试', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await waitForPageLoad(page)

    // 跳过极光背景，直接进入应用
    try {
      await waitAndClick(page, '.action-button')
      await page.waitForSelector('.aurora-app-overlay', { state: 'visible', timeout: 3000 })
    } catch (error) {
      // 可能已经跳过引导页
    }
  })

  test('本地存储数据完整保存 - 任务和项目数据应该存在', async ({ page }) => {
    // 预置测试数据
    await setTestData(page, PROJECT_TEST_DATA)
    await page.reload()

    // 重新获取数据
    const savedData = await getTestData(page)

    // 验证数据完整性
    expect(savedData).toBeTruthy()
    expect(savedData.version).toBe('1.0')
    expect(Array.isArray(savedData.tasks)).toBe(true)
    expect(Array.isArray(savedData.projects)).toBe(true)
    expect(savedData.tasks.length).toBeGreaterThan(0)
    expect(savedData.projects.length).toBeGreaterThan(0)
  })

  test('新创建任务应该自动保存', async ({ page }) => {
    // 获取初始任务数
    const initialData = await getTestData(page)
    const initialTaskCount = initialData?.tasks?.length || 0

    // 创建新任务
    await waitAndClick(page, [
      'button:has-text("新建任务")',
      '.apple-button:has-text("新建任务")'
    ])

    await page.waitForSelector('.task-modal', { state: 'visible' })

    const newTaskTitle = '自动保存测试任务'
    await page.fill('input[placeholder*="标题"]', newTaskTitle)
    await page.fill('textarea[placeholder*="描述"]', '这是一个测试自动保存的任务')

    await waitAndClick(page, 'button:has-text("保存")')
    await page.waitForTimeout(1000) // 等待自动保存

    // 验证新数据已保存到本地存储
    const updatedData = await getTestData(page)
    expect(updatedData.tasks).toHaveLength(initialTaskCount + 1)

    // 验证新任务存在
    const newTask = updatedData.tasks.find(task => task.title === newTaskTitle)
    expect(newTask).toBeDefined()
    expect(newTask.status).toBe('todo')
  })

  test('组件间数据同步 - 任务状态变更后应该是持久化的', async ({ page }) => {
    // 创建测试任务
    const testTask = createTestTaskData({
      title: '数据同步测试任务',
      status: 'todo'
    })

    const initialData = {
      version: '1.0',
      tasks: [testTask],
      projects: PROJECT_TEST_DATA.projects,
      settings: PROJECT_TEST_DATA.settings
    }

    await setTestData(page, initialData)
    await page.reload()

    // 改变任务状态（通过拖拽或按钮）
    const taskCard = await page.locator('.kanban-task').filter({ hasText: '数据同步测试任务' })
    await taskCard.hover()

    // 尝试找到完成按钮
    const completeBtn = await taskCard.locator('button:has-text("完成")').first()
    if (completeBtn) {
      await completeBtn.click()
      await page.waitForTimeout(1000)
    }

    // 检查数据是否已更新
    const updatedData = await getTestData(page)
    const updatedTask = updatedData.tasks.find(t => t.id === testTask.id)

    expect(updatedTask.status).toBe('done')
    expect(updatedTask.completedAt).toBeTruthy()
  })

  test('页面刷新后数据完整性', async ({ page }) => {
    const preData = {
      version: "1.0",
      tasks: [
        createTestTaskData({ title: '刷新测试任务', tags: ['刷新', '测试'] })
      ],
      projects: [PROJECT_TEST_DATA.projects[0]],
      settings: PROJECT_TEST_DATA.settings
    }

    // 设置测试数据
    await setTestData(page, preData)

    // 刷新页面
    await page.reload()
    await page.waitForLoadState('networkidle')

    // 等到应用界面加载
    try {
      await page.waitForSelector('.aurora-app-overlay', { state: 'visible', timeout: 3000 })
    } catch (error) {
      // 可能需要点击极光背景
      await waitAndClick(page, '.action-button')
    }

    // 重新获取数据
    const postReloadData = await getTestData(page)

    // 验证数据完整性
    expect(postReloadData.version).toBe('1.0')
    expect(postReloadData.tasks.length).toBe(1)
    expect(postReloadData.projects.length).toBe(1)

    // 验证具体数据未被损坏
    const restoredTask = postReloadData.tasks[0]
    expect(restoredTask).toBeDefined()
    expect(restoredTask.title).toBe('刷新测试任务')
    expect(restoredTask.tags).toContain('刷新')
  })
})