import { expect } from '@playwright/test'

/**
 * 等待页面完全加载
 */
export async function waitForPageLoad(page) {
  await page.waitForLoadState('domcontentloaded')
  await page.waitForLoadState('networkidle')
}

/**
 * 等待项目中数据加载完成
 */
export async function waitForDataLoading(page) {
  try {
    await page.waitForSelector('.loading-state, [data-testid="loading-state"]', { state: 'hidden', timeout: 1000 })
  } catch (error) {
    // 加载状态可能已经不存在，继续测试
  }
}

/**
 * 获取当前任务数量
 */
export async function getTaskCount(page, column = null) {
  if (column) {
    const columnTasks = await page.locator(`.kanban-column[data-status="${column}"] .kanban-task-card`).count()
    return columnTasks
  } else {
    const allTasks = await page.locator('.kanban-task-card').count()
    return allTasks
  }
}

/**
 * 创建测试任务数据
 */
export function createTestTaskData(overrides = {}) {
  const timestamp = Date.now()
  return {
    title: `测试任务 ${timestamp}`,
    description: `这是测试任务的描述内容 - ${timestamp}`,
    status: 'todo',
    priority: 'medium',
    tags: ['测试', '自动化'],
    dueDate: null,
    projectId: null,
    ...overrides
  }
}

/**
 * 等待并点击按钮，处理多个选择器
 */
export async function waitAndClick(page, selectors) {
  const selectorArray = Array.isArray(selectors) ? selectors : [selectors]
  let lastError = null

  for (const selector of selectorArray) {
    try {
      // 等待元素可见
      await page.waitForSelector(selector, { state: 'visible', timeout: 3000 })
      // 点击元素
      await page.click(selector)
      return selector // 成功点击，返回使用的选择器
    } catch (error) {
      lastError = error
      continue
    }
  }

  // 如果所有选择器都失败了，记录当前页面内容
  const currentContent = await page.locator('body').innerText()
  throw new Error(`无法找到并点击选择器: ${selectorArray.join(', ')}\n当前页面内容包含: ${currentContent.slice(0, 200)}...`)
}

/**
 * 等待元素出现并执行验证
 */
export async function waitAndVerify(page, selector, verifyFn, options = {}) {
  const { timeout = 5000, errorMessage = '验证失败' } = options

  await page.waitForSelector(selector, { timeout })
  const element = await page.locator(selector)

  if (verifyFn) {
    const result = await verifyFn(element)
    if (!result) {
      throw new Error(errorMessage)
    }
  }

  return element
}

/**
 * 清除所有任务
 */
export async function clearAllTasks(page) {
  await page.evaluate(() => {
    localStorage.removeItem('project-management-data')
  })
  await page.reload()
}

/**
 * 设置测试本地存储数据
 */
export async function setTestData(page, data) {
  await page.evaluate((testData) => {
    localStorage.setItem('project-management-data', JSON.stringify(testData))
  }, data)
}

/**
 * 获取本地存储数据
 */
export async function getTestData(page) {
  return await page.evaluate(() => {
    const data = localStorage.getItem('project-management-data')
    return data ? JSON.parse(data) : null
  })
}

/**
 * 等待指定数量任务出现在页面上
 */
export async function waitForTaskCount(page, expectedCount, timeout = 10000) {
  await page.evaluate(
    ({ count }) => {
      const tasks = document.querySelectorAll('.kanban-task-card')
      if (tasks.length === count) {
        return true // 已经找到正确数量
      }

      return new Promise((resolve) => {
        const observer = new MutationObserver(() => {
          const currentTasks = document.querySelectorAll('.kanban-task-card')
          if (currentTasks.length === count) {
            observer.disconnect()
            resolve(true)
          }
        })
        observer.observe(document.body, { childList: true, subtree: true })

        setTimeout(() => {
          observer.disconnect()
          resolve(false)
        }, timeout)
      })
    },
    { count: expectedCount },
    { timeout }
  )
}

/**
 * 验证错误消息或提示
 */
export async function verifyToastMessage(page, expectedMessage) {
  await page.evaluate((message) => {
    return new Promise((resolve) => {
      // 监听alert事件
      const originalAlert = window.alert
      window.alert = (text) => {
        window.alert = originalAlert
        resolve(text)
      }

      // 如果有其他提示机制也在这里处理
      setTimeout(() => {
        window.alert = originalAlert
        const bodyText = document.body.textContent || ''
        if (bodyText.includes(message)) {
          resolve(message)
        } else {
          resolve(null)
        }
      }, 3000)
    })
  }, { message: expectedMessage }).then(actualMessage => {
    expect(actualMessage).toBe(expectedMessage)
    return actualMessage
  })
}

/**
 * 执行拖拽操作
 */
export async function dragAndDrop(page, sourceSelector, targetSelector) {
  const sourceElement = await page.locator(sourceSelector).first()
  const targetElement = await page.locator(targetSelector).first()

  await sourceElement.hover()
  await page.mouse.down()
  await targetElement.hover()
  await page.mouse.up()

  // 等待拖拽动画完成
  await page.waitForTimeout(500)
}

/**
 * 等待并成功创建任务
 */
export async function createTaskViaModal(page, taskData) {
  // 点击新建任务按钮 DOM 选择器
  await waitAndClick(page, [
    'button.apple-button:has-text("新建任务")',
    'button[title="新建任务"]'
  ])

  // 等待模态框
  await page.waitForSelector('[role="dialog"], .modal, .task-modal', { state: 'visible' })

  // 填写表单
  if (taskData.title) {
    // 标题输入框选择器
    await page.fill(
      'input.apple-input[placeholder*="标题"], ' +
      'input[placeholder*="标题"], ' +
      'input[type="text"]',
      taskData.title
    )
  }

  if (taskData.description) {
    // 描述输入框选择器
    await page.fill(
      'textarea.apple-input[placeholder*="描述"], ' +
      'textarea[placeholder*="描述"], ' +
      'textarea',
      taskData.description
    )
  }

  if (taskData.status) {
    // 状态选择器
    const statusSelect = await page.locator('select.apple-input:has(option)').first()
    await statusSelect.selectOption(taskData.status)
  }

  if (taskData.priority) {
    // 优先级选择器
    const prioritySelects = await page.locator('select.apple-input:has(option)').all()
    for (const select of prioritySelects) {
      const hasPriority = await select.locator(`option[value="${taskData.priority}"]`).isVisible()
      if (hasPriority) {
        await select.selectOption(taskData.priority)
        break
      }
    }
  }

  // 保存任务
  await waitAndClick(page, [
    'button:has-text("保存")',
    '.modal-footer button:has-text("保存")',
    'button[type="submit"]'
  ])

  // 等待模态框消失
  try {
    await page.waitForSelector('[role="dialog"]', { state: 'hidden' })
  } catch (error) {
    // 模态框可能没有完全隐藏，等待更新完成
    await page.waitForTimeout(1000)
  }

  // 等待页面更新
  await waitForDataLoading(page)
}

/**
 * 验证任务呈现在界面上
 */
export async function verifyTaskExists(page, taskTitle) {
  const taskElement = await page.locator(`.kanban-task-card:has-text("${taskTitle}"), .kanban-task:has-text("${taskTitle}")`).first()
  await expect(taskElement).toBeVisible()
  return taskElement
}

export default {
  waitForPageLoad,
  waitForDataLoading,
  getTaskCount,
  createTestTaskData,
  waitAndClick,
  waitAndVerify,
  clearAllTasks,
  setTestData,
  getTestData,
  waitForTaskCount,
  verifyToastMessage,
  dragAndDrop,
  createTaskViaModal,
  verifyTaskExists
}