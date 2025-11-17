import { createApp } from 'vue'
import './style.css'
import App from './App.vue'
import { dataService } from './services/dataService'

// 创建Vue应用并挂载，并全局提供数据服务（供 inject('dataService') 使用）
const app = createApp(App)
app.provide('dataService', dataService)
app.mount('#app')