import { createApp } from 'vue'
import App from './App.vue'
import './style.css'
import { dataService } from './services/dataService'

const app = createApp(App)
app.provide('dataService', dataService)
app.mount('#app')
