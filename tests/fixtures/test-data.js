/**
 * 测试数据结构
 */

export const PROJECT_TEST_DATA = {
  version: "1.0",
  tasks: [
    {
      id: "task-complete-test-1",
      title: "已完成的任务",
      description: "测试完成状态的示例任务",
      status: "done",
      priority: "high",
      tags: ["完成", "测试"],
      projectId: "project-test-1",
      createdAt: "2024-01-01T10:00:00.000Z",
      updatedAt: "2024-01-01T12:00:00.000Z",
      completedAt: "2024-01-01T12:00:00.000Z"
    },
    {
      id: "task-progress-test-2",
      title: "进行中的任务",
      description: "测试进行中状态的示例任务",
      status: "inProgress",
      priority: "medium",
      tags: ["进行中", "测试"],
      projectId: "project-test-1",
      createdAt: "2024-01-01T10:00:00.000Z",
      updatedAt: "2024-01-01T11:00:00.000Z",
      completedAt: null
    },
    {
      id: "task-todo-test-3",
      title: "待办任务",
      description: "测试待办状态的示例任务",
      status: "todo",
      priority: "low",
      tags: ["待办", "测试"],
      projectId: "project-test-2",
      createdAt: "2024-01-01T09:00:00.000Z",
      updatedAt: "2024-01-01T09:00:00.000Z",
      completedAt: null
    }
  ],
  projects: [
    {
      id: "project-test-1",
      name: "测试项目 Alpha",
      description: "核心功能测试项目",
      columns: [
        { id: "col-1", title: "待办", status: "todo", order: 0 },
        { id: "col-2", title: "进行中", status: "inProgress", order: 1 },
        { id: "col-3", title: "已完成", status: "done", order: 2 }
      ],
      createdAt: "2024-01-01T08:00:00.000Z",
      updatedAt: "2024-01-01T08:00:00.000Z"
    },
    {
      id: "project-test-2",
      name: "测试项目 Beta",
      description: "UI/UX测试项目",
      columns: [
        { id: "col-4", title: "代劳", status: "todo", order: 0 },
        { id: "col-5", title: "进行中", status: "inProgress", order: 1 },
        { id: "col-6", title: "已完成", status: "done", order: 2 }
      ],
      createdAt: "2024-01-01T07:00:00.000Z",
      updatedAt: "2024-01-01T07:00:00.000Z"
    }
  ],
  settings: {
    theme: "light",
    language: "zh-CN",
    autoSave: true,
    defaultTaskStatus: "todo",
    defaultTaskPriority: "medium"
  },
  version: "1.0"
}

export const EMPTY_PROJECT_DATA = {
  version: "1.0",
  tasks: [],
  projects: [
    {
      id: "default-empty-project",
      name: "我的第一个项目",
      description: "开始使用看板管理您的任务",
      columns: [
        { id: "col-default-1", title: "待办", status: "todo", order: 0 },
        { id: "col-default-2", title: "进行中", status: "inProgress", order: 1 },
        { id: "col-default-3", title: "已完成", status: "done", order: 2 }
      ],
      createdAt: "2024-01-01T00:00:00.000Z",
      updatedAt: "2024-01-01T00:00:00.000Z"
    }
  ],
  settings: {
    theme: "light",
    language: "zh-CN",
    autoSave: true,
    defaultTaskStatus: "todo",
    defaultTaskPriority: "medium"
  },
  version: "1.0"
}

export const INVALID_JSON_DATA = {
  tasks: [
    {
      id: "invalid-task-1",
      title: "", // 无效标题
      description: null,
      status: "invalid_status", // 无效状态
      priority: "invalid_priority", // 无效优先级
      tags: "不是数组", // 无效格式
      projectId: null,
      createdAt: "invalid-date",
      updatedAt: "invalid-date"
    }
  ],
  projects: [
    {
      id: "invalid-project",
      name: "", // 空名称
      description: null,
      columns: "不是数组", // 无效格式
      createdAt: "invalid-date",
      updatedAt: "invalid-date"
    }
  ],
  settings: {
    theme: "invalid_theme"
  },
  version: "invalid"
}

/**
 * 生成新的测试任务数据
 */
export function generateTestTask(prefix = "task", overrides = {}) {
  const timestamp = Date.now()
  return {
    id: `${prefix}-${timestamp}`,
    title: `${prefix}测试任务-${timestamp}`,
    description: `${prefix}测试描述-${timestamp}`,
    status: "todo",
    priority: "medium",
    tags: [`${prefix}`, "测试", "自动化"],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    completedAt: null,
    ...overrides
  }
}

/**
 * 生成新的测试项目数据
 */
export function generateTestProject(prefix = "project") {
  const timestamp = Date.now()
  return {
    id: `${prefix}-${timestamp}`,
    name: `${prefix}测试项目-${timestamp}`,
    description: `${prefix}测试项目描述-${timestamp}`,
    columns: [
      { id: `${prefix}-col-1`, title: "待办", status: "todo", order: 0 },
      { id: `${prefix}-col-2`, title: "进行中", status: "inProgress", order: 1 },
      { id: `${prefix}-col-3`, title: "已完成", status: "done", order: 2 }
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
}