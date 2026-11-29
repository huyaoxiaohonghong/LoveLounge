<template>
  <div class="error-page">
    <div class="error-card">
      <div class="error-code">404</div>
      <h1>星图上未找到该坐标</h1>
      <p>抱歉，您访问的策展控制台页面不存在或已被移至其他星域。</p>
      <a-button type="primary" size="large" @click="$router.push('/dashboard')">
        返回恋与酒歌控制台
      </a-button>
    </div>
  </div>
</template>

<style lang="scss" scoped>
@use '@/styles/variables' as *;

.error-page {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 24px;
  background: radial-gradient(circle at top, rgba($primary-color, 0.14), transparent 55%), $bg-pure-black;
}

.error-card {
  max-width: 460px;
  width: 100%;
  text-align: center;
  padding: 48px 36px;
  border-radius: 24px;
  background: linear-gradient(160deg, rgba(24, 20, 36, 0.94), rgba(14, 12, 23, 0.98));
  border: 1px solid $glass-border;
  box-shadow: $shadow-lg;

  .error-code {
    font-family: $font-display-en;
    font-size: 76px;
    font-weight: 600;
    line-height: 1;
    margin-bottom: 12px;
    background: linear-gradient(120deg, $primary-light, $accent-color);
    background-clip: text;
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }

  h1 {
    font-family: $font-serif;
    font-size: 22px;
    color: $text-primary;
    margin: 0 0 10px;
  }

  p {
    color: $text-secondary;
    font-size: 14px;
    line-height: 1.7;
    margin: 0 0 26px;
  }
}
</style>
