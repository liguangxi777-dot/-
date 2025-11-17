<template>
  <div :class="containerClasses" v-bind="$attrs">
    <div class="aurora-container">
      <!-- 极光动画层 -->
      <div class="aurora-layer">
        <div class="aurora-gradient"></div>
        <div class="aurora-overlay"></div>
      </div>

      <!-- 径向渐变遮罩 -->
      <div
        v-if="showRadialGradient"
        class="radial-gradient-mask"
      ></div>
    </div>

    <!-- 内容插槽 -->
    <div class="aurora-content">
      <slot>
        <!-- 默认内容 -->
        <div class="default-content">
          <h1 class="text-4xl md:text-7xl font-bold text-center">
            背景灯效很炫酷
          </h1>
          <p class="font-extralight text-base md:text-4xl py-4 text-center">
            而这就是化学灼伤效果
          </p>
          <button class="aurora-button">
            开始探索
          </button>
        </div>
      </slot>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

// Props定义
const props = defineProps({
  showRadialGradient: {
    type: Boolean,
    default: true
  },
  animationSpeed: {
    type: String,
    default: 'normal', // 'slow' | 'normal' | 'fast'
  },
  intensity: {
    type: String,
    default: 'medium' // 'low' | 'medium' | 'high'
  }
})

// 计算属性
const containerClasses = computed(() => {
  return [
    'aurora-background',
    `aurora-speed-${props.animationSpeed}`,
    `aurora-intensity-${props.intensity}`
  ].join(' ')
})

// 动画速度映射
const speedMap = {
  slow: '15s',
  normal: '12s',
  fast: '8s'
}

const intensityMap = {
  low: '15%',
  medium: '25%',
  high: '35%'
}
</script>

<style scoped>
/* 极光背景容器 */
.aurora-background {
  position: relative;
  width: 100%;
  min-height: 100vh;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg,
    #f8fafc 0%,
    #f1f5f9 50%,
    #e2e8f0 100%
  );
  color: #1e293b;
  z-index: 1;
}

/* 暗黑模式支持 */
@media (prefers-color-scheme: dark) {
  .aurora-background {
    background: linear-gradient(135deg,
      #0f172a 0%,
      #1e293b 50%,
      #334155 100%
    );
    color: #f1f5f9;
  }
}

/* 极光容器 */
.aurora-container {
  position: absolute;
  inset: 0;
  overflow: hidden;
  z-index: 0;
}

/* 极光动画层 */
.aurora-layer {
  position: absolute;
  inset: -50px;
  overflow: hidden;
}

/* 极光渐变 - 主要动画效果 */
.aurora-gradient {
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(
    100deg,
    #3b82f6 0%,
    #60a5fa 10%,
    #93c5fd 15%,
    #a5b4fc 20%, #ddd6fe 25%,
    #60a5fa 30%,
    #3b82f6 35%,
    #2563eb 40%
  );
  background-size: 300% 300%;
  animation: aurora-flow 12s ease-in-out infinite;
  opacity: 0.3;
  filter: blur(20px);
  transform: scale(1.2);
}

/* 极光覆盖层 */
.aurora-overlay {
  position: absolute;
  inset: 0;
  background-image:
    repeating-linear-gradient(
      100deg,
      transparent 0%,
      transparent 60%,
      rgba(255, 255, 255, 0.1) 70%,
      transparent 80%,
      transparent 100%
    );
  background-size: 600% 600%;
  animation: overlay-shift 15s ease-in-out infinite;
  mix-blend-mode: overlay;
  opacity: 0.6;
}

/* 径向渐变遮罩 */
.radial-gradient-mask {
  position: absolute;
  inset: 0;
  background: radial-gradient(
    ellipse at 70% 30%,
    transparent 20%,
    rgba(0, 0, 0, 0.3) 60%,
    rgba(0, 0, 0, 0.6) 80%,
    rgba(0, 0, 0, 0.8) 100%
  );
  mix-blend-mode: multiply;
  pointer-events: none;
  z-index: 1;
}

/* 内容容器 */
.aurora-content {
  position: relative;
  z-index: 2;
  pointer-events: auto;
  max-width: 900px;
  margin: 0 auto;
  padding: 2rem;
}

/* 默认内容样式 */
.default-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  text-align: center;
}

.aurora-button {
  background: linear-gradient(135deg, #000 0%, #333 100%);
  color: white;
  border: none;
  border-radius: 9999px;
  padding: 12px 32px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
  transform: translateY(0);
}

.aurora-button:hover {
  transform: translateY(-4px);
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.4);
}

/* 动画关键帧 */
@keyframes aurora-flow {
  0% {
    background-position: 0% 50%;
    transform: rotate(0deg) scale(1.2);
  }
  25% {
    background-position: 50% 100%;
    transform: rotate(90deg) scale(1.3);
  }
  50% {
    background-position: 100% 50%;
    transform: rotate(180deg) scale(1.2);
  }
  75% {
    background-position: 50% 0%;
    transform: rotate(270deg) scale(1.3);
  }
  100% {
    background-position: 0% 50%;
    transform: rotate(360deg) scale(1.2);
  }
}

@keyframes overlay-shift {
  0%, 100% {
    background-position: 0% 50%;
    opacity: 0.6;
  }
  25% {
    background-position: 100% 50%;
    opacity: 0.3;
  }
  50% {
    background-position: 100% 100%;
    opacity: 0.8;
  }
  75% {
    background-position: 0% 100%;
    opacity: 0.4;
  }
}

/* 动画速度变化 */
.aurora-speed-medium .aurora-gradient {
  animation-duration: 12s;
}

.aurora-speed-slow .aurora-gradient {
  animation-duration: 18s;
}

.aurora-speed-fast .aurora-gradient {
  animation-duration: 8s;
}

/* 暗黑模式下的颜色调整 */
@media (prefers-color-scheme: dark) {
  .aurora-background .aurora-button {
    background: linear-gradient(135deg, #fff 0%, #f0f0f0 100%);
    color: #000;
  }

  .aurora-background .aurora-button:hover {
    box-shadow: 0 8px 30px rgba(255, 255, 255, 0.2);
  }

  .radial-gradient-mask {
    background: radial-gradient(
      ellipse at 70% 30%,
      transparent 20%,
      rgba(255, 255, 255, 0.1) 60%,
      rgba(255, 255, 255, 0.2) 80%,
      rgba(255, 255, 255, 0.3) 100%
    );
    mix-blend-mode: screen;
  }
}

/* 强度控制 */
.aurora-intensity-low .aurora-gradient {
  opacity: 0.15;
}

.aurora-intensity-medium .aurora-gradient {
  opacity: 0.25;
}

.aurora-intensity-high .aurora-gradient {
  opacity: 0.4;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .aurora-content {
    padding: 1rem;
  }

  .default-content h1 {
    font-size: 2.5rem;
  }

  .default-content p {
    font-size: 1.2rem;
  }

  .aurora-button {
    padding: 10px 24px;
    font-size: 14px;
  }
}

@media (max-width: 480px) {
  .aurora-content {
    padding: 0.5rem;
  }

  .default-content h1 {
    font-size: 2rem;
  }

  .default-content p {
    font-size: 1rem;
  }
}
</style>