<template>
  <AuroraBackground :show-radial-gradient="true" animation-speed="normal" intensity="medium">
    <!-- 动画内容区域 -->
    <div class="animated-content">
      <div class="content-text">
        <div class="main-title">{{ title }}</div>
        <div class="subtitle">{{ subtitle }}</div>
      </div>

      <button
        class="action-button"
        @click="handleAction"
      >
        {{ buttonText }}
      </button>
    </div>
  </AuroraBackground>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import AuroraBackground from './AuroraBackground.vue'

// 状态管理
const isAnimating = ref(false)
const title = ref('项目管理系统')
const subtitle = ref('高效的看板式任务管理工具')
const buttonText = ref('立即体验')

// 动画控制
onMounted(async () => {
  await nextTick()
  isAnimating.value = true
})

// 事件处理
const handleAction = (event) => {
  // 触发一个自定义事件，主页面可以监听这个事件
  emit('action-click', {
    message: '用户点击了按钮',
    timestamp: Date.now()
  })

  // 简单的反馈效果
  const button = event.target
  button.style.transform = 'scale(0.95)'
  setTimeout(() => {
    button.style.transform = 'scale(1)'
  }, 150)
}

// 定义可以触发的事件
const emit = defineEmits(['action-click'])
</script>

<style scoped>
/* 动画内容样式 */
.animated-content {
  position: relative;
  z-index: 10;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2rem;
  text-align: center;
  min-height: 60vh;
  padding: 2rem;
}

.content-text {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  animation: fadeInUp 1.8s cubic-bezier(0.16, 1, 0.3, 1) 0.4s both;
}

.main-title {
  font-size: 3rem;
  font-weight: 900;
  background: linear-gradient(
    135deg,
    #2563eb 0%,
    #3b82f6 25%,
    #60a5fa 50%,
    #a5b4fc 75%,
    #c4b5fd 100%
  );
  background-clip: text;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  line-height: 1.1;
  letter-spacing: -0.02em;
  background-size: 200%;
  animation: backgroundGradient 8s ease-in-out infinite;
}

.subtitle {
  font-size: 1.25rem;
  font-weight: 300;
  line-height: 1.6;
  max-width: 560px;
  color: #94a3b8;
  opacity: 0.9;
}

.action-button {
  position: relative;
  overflow: hidden;
  background: linear-gradient(135deg,
    rgba(37, 99, 235, 0.9) 0%,
    rgba(59, 130, 245, 0.9) 50%,
    rgba(147, 197, 253, 0.9) 100%
  );
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 99px;
  padding: 0.875rem 2rem;
  font-size: 1rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  backdrop-filter: blur(8px);
  box-shadow: 0 4px 24px rgba(37, 99, 235, 0.25);
  animation: fadeInScale 1.2s cubic-bezier(0.16, 1, 0.3, 1) 0.6s both;
  position: relative;
}

.action-button::before {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(255, 255, 255, 0.3),
    transparent
  );
  transform: translateX(-100%);
  transition: transform 0.5s;
}

.action-button:hover::before {
  transform: translateX(200%);
}

.action-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 40px rgba(37, 99, 235, 0.35);
  background: linear-gradient(135deg,
    rgba(37, 99, 235, 0.95) 0%,
    rgba(59, 130, 245, 0.95) 50%,
    rgba(147, 197, 253, 0.95) 100%
  );
}

.action-button:active {
  transform: translateY(-1px);
}

/* 文字渐变动画 */
@keyframes backgroundGradient {
  0%, 100% {
    background-position: 0% 50%;
  }
  50% {
    background-position: 100% 50%;
  }
}

/* 入场动画 */
@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(80px) scale(0.9);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes fadeInScale {
  from {
    opacity: 0;
    transform: scale(0.8) translateY(40px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

/* 暗黑模式适配 */
@media (prefers-color-scheme: dark) {
  .main-title {
    background: linear-gradient(
      135deg,
      #60a5fa 0%,
      #93c5fd 25%,
      #a5b4fc 50%,
      #c4b5fd 75%,
      #d8b4fe 100%
    );
    background-clip: text;
    -webkit-background-clip: text;
  }

  .subtitle {
    color: #cbd5e1;
  }
}

/* 响应式设计 */
@media (max-width: 768px) {
  .animated-content {
    padding: 1rem;
    gap: 1.5rem;
  }

  .main-title {
    font-size: 2rem;
  }

  .subtitle {
    font-size: 1rem;
    padding: 0 0.5rem;
  }

  .action-button {
    padding: 0.75rem 1.5rem;
    font-size: 1rem;
  }
}

@media (max-width: 480px) {
  .animated-content {
    gap: 1rem;
    min-height: 70vh;
  }

  .main-title {
    font-size: 1.75rem;
  }

  .subtitle {
    font-size: 0.9rem;
    max-width: 320px;
  }
}

/* 性能优化 */
@supports (transform: translateZ(0)) {
  .animated-content > * {
    will-change: transform, opacity;
  }
}
</style>