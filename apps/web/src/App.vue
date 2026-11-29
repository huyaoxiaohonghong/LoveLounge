<template>
  <div class="portal-page">
    <!-- Reading Progress Hairline -->
    <div class="scroll-progress" :style="{ transform: `scaleX(${scrollProgress})` }" aria-hidden="true"></div>

    <!-- Toast Notification -->
    <transition name="toast-pop">
      <div v-if="toast.visible" class="portal-toast" :class="toast.type" role="status">
        {{ toast.text }}
      </div>
    </transition>

    <!-- Velvet Atmospheric Backdrop + Tactile Film Grain -->
    <div class="portal-backdrop" aria-hidden="true">
      <div class="nebula nebula-rose"></div>
      <div class="nebula nebula-champagne"></div>
      <div class="nebula nebula-plum"></div>
      <div class="star-grid"></div>
      <div class="film-grain"></div>
    </div>

    <!-- Sticky Velvet Glass Navigation -->
    <header class="portal-nav" :class="{ scrolled: isScrolled }">
      <div class="nav-inner">
        <a href="#top" class="brand" @click.prevent="scrollTo('top')">
          <span class="brand-mark">
            <img src="@/assets/logo.svg" alt="LoveLounge Logo" />
          </span>
          <span class="brand-text">
            <strong>{{ siteInfo.name }}</strong>
            <small>恋与酒歌 · Velvet Salon</small>
          </span>
        </a>

        <nav class="nav-links" aria-label="主导航">
          <a
            v-for="nav in navItems"
            :key="nav.id"
            :href="`#${nav.id}`"
            :class="{ active: activeSection === nav.id }"
            @click.prevent="scrollTo(nav.id)"
          >
            {{ nav.label }}
          </a>
        </nav>

        <div class="nav-actions">
          <button type="button" class="nav-matcher" @click="matcherOpen = true">
            <span>今晚喝什么</span>
          </button>

          <button
            v-if="siteInfo.allowPublicCardSubmit"
            type="button"
            class="nav-compose"
            @click="composerOpen = true"
          >
            <span>写一封信</span>
          </button>

          <button type="button" class="nav-explore" @click="scrollTo('galaxy')">
            <span>进入星河观测台</span>
            <svg viewBox="0 0 24 24" class="ico" aria-hidden="true">
              <path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>

          <button
            type="button"
            class="mobile-menu-btn"
            aria-label="切换导航菜单"
            @click="mobileMenuOpen = !mobileMenuOpen"
          >
            <svg viewBox="0 0 24 24" class="ico-lg" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
            </svg>
          </button>
        </div>
      </div>

      <!-- Mobile Dropdown Nav -->
      <transition name="slide-down">
        <div v-if="mobileMenuOpen" class="mobile-nav">
          <a
            v-for="nav in navItems"
            :key="nav.id"
            :href="`#${nav.id}`"
            :class="{ active: activeSection === nav.id }"
            @click.prevent="scrollTo(nav.id)"
          >
            {{ nav.label }}
          </a>
          <button
            type="button"
            class="mobile-matcher-btn"
            @click="mobileMenuOpen = false; matcherOpen = true"
          >
            🍸 今晚喝什么 · 微醺情绪匹配
          </button>
          <button
            v-if="siteInfo.allowPublicCardSubmit"
            type="button"
            class="mobile-compose-btn"
            @click="mobileMenuOpen = false; composerOpen = true"
          >
            ✦ 投递一封星空信笺
          </button>
        </div>
      </transition>
    </header>

    <main id="top" class="portal-main">
      <!-- Graceful Load Error Banner -->
      <div v-if="loadError" class="load-error-banner" role="alert">
        <span>星河连接暂时波动：{{ loadError }}</span>
        <button type="button" class="retry-btn" @click="fetchPortal">重新点亮星河</button>
      </div>
      <!-- Editorial Magazine Hero -->
      <section class="hero-section">
        <div class="hero-grid">
          <div class="hero-copy">
            <div class="hero-edition">
              <span class="edition-dot"></span>
              <span class="edition-en">NOCTURNE EDITION 2026</span>
              <span class="edition-sep">/</span>
              <span>免登录公开漫游</span>
            </div>

            <p class="hero-whisper">Between Starlight &amp; Midnight Pours</p>

            <h1 class="hero-title">
              在星河与微醺之间，<br />
              <span class="gradient-accent">收藏每一封心动</span>
            </h1>

            <p class="hero-desc">
              {{ siteInfo.description }}
              打开网址即可步入星夜沙龙：漫游 3D 爱情宇宙、展读旅人留下的温柔信笺，翻阅深夜酒馆的专属特调酒单。
            </p>

            <div class="hero-buttons">
              <button type="button" class="btn-hero primary" @click="scrollTo('galaxy')">
                <span>漫游 3D 爱情星河</span>
                <svg viewBox="0 0 24 24" class="ico" aria-hidden="true">
                  <path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </button>
              <button type="button" class="btn-hero compose" @click="matcherOpen = true">
                <span>今晚喝什么 ✦</span>
              </button>
              <button
                v-if="siteInfo.allowPublicCardSubmit"
                type="button"
                class="btn-hero ghost"
                @click="composerOpen = true"
              >
                <span>投递星空信笺</span>
              </button>
              <button type="button" class="btn-hero ghost" @click="drawSerendipity">
                <span>随机邂逅</span>
              </button>
            </div>

            <!-- Live Metrics Strip -->
            <div class="hero-metrics">
              <div class="metric-item">
                <strong>{{ stats.loveCardCount }}</strong>
                <span>封公开信笺</span>
              </div>
              <div class="metric-divider"></div>
              <div class="metric-item">
                <strong>{{ stats.cocktailCount }}</strong>
                <span>款原创特调</span>
              </div>
              <div class="metric-divider"></div>
              <div class="metric-item">
                <strong>{{ stats.totalLikes.toLocaleString() }}</strong>
                <span>次心动点赞</span>
              </div>
              <div class="metric-divider"></div>
              <div class="metric-item">
                <strong>{{ stats.baseCount }}</strong>
                <span>种馆藏基酒</span>
              </div>
            </div>
          </div>

          <!-- Tactile Salon Showcase (Wax-Seal Letter + Bartender Tasting Card) -->
          <div class="hero-showcase">
            <article
              v-if="featuredCard"
              class="showcase-card letter-preview"
              :style="{ '--card-tint': featuredCard.backgroundColor || '#E86A92' }"
              @click="openCardDetail(featuredCard)"
            >
              <div class="inner-frame">
                <div class="showcase-label">
                  <span class="label-en">TONIGHT'S LETTER · 今晚信笺</span>
                  <span class="wax-seal" aria-hidden="true">♥</span>
                </div>
                <p class="preview-recipient">DEAR {{ featuredCard.recipientName || '远方的你' }}</p>
                <p class="preview-quote">“{{ featuredCard.content }}”</p>
                <div class="preview-footer">
                  <span>—— {{ featuredCard.senderName }}</span>
                  <span class="read-link">展信细读 · {{ featuredCard.likeCount }} 心动 →</span>
                </div>
              </div>
            </article>

            <article
              v-if="featuredCocktail"
              class="showcase-card drink-preview"
              :style="{ '--drink-tint': featuredCocktail.baseColor || '#E6B87D' }"
              @click="openCocktailDetail(featuredCocktail)"
            >
              <div class="showcase-label">
                <span class="label-en">HEAD BARTENDER'S POUR · 今日推荐</span>
                <span class="mini-stat">{{ featuredCocktail.baseName }} · {{ featuredCocktail.alcoholContent }}°</span>
              </div>
              <div class="drink-preview-body">
                <div class="drink-mini-art">
                  <img
                    v-if="featuredCocktail.imageUrl"
                    :src="resolveAssetUrl(featuredCocktail.imageUrl)"
                    :alt="featuredCocktail.name"
                  />
                  <div v-else class="mini-glass-svg">
                    <CocktailGlassArt
                      :base-en="featuredCocktail.baseNameEn"
                      :color="featuredCocktail.baseColor"
                      :uid="`hero-${featuredCocktail.id}`"
                    />
                  </div>
                </div>
                <div class="drink-preview-info">
                  <h3>{{ featuredCocktail.name }}</h3>
                  <p>{{ featuredCocktail.description }}</p>
                  <div class="drink-preview-tags">
                    <span v-for="ing in featuredCocktail.ingredients.slice(0, 3)" :key="ing.id">
                      {{ ing.name }} {{ ing.amount }}{{ ing.unit }}
                    </span>
                  </div>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      <div class="editorial-divider" aria-hidden="true"><span>✦</span></div>

      <!-- Section 1: 3D Love Galaxy -->
      <section id="galaxy" class="portal-section">
        <div class="section-head">
          <div class="section-eyebrow">
            <span class="sec-num">01</span>
            <span class="sec-en">CELESTIAL OBSERVATORY</span>
          </div>
          <h2>3D 爱情星河</h2>
          <p>每一封恋爱卡片与每一杯深夜特调，都是一颗悬于丝绒夜空中的星辰。轻触星体，聆听背后的浪漫故事。</p>
        </div>

        <PublicGalaxyCanvas
          :love-cards="loveCards"
          :cocktails="cocktails"
          :loading="loading"
          @select-card="openCardDetail"
          @select-cocktail="openCocktailDetail"
        />
      </section>

      <div class="editorial-divider" aria-hidden="true"><span>✦</span></div>

      <!-- Section 2: Love Cards Stationery Wall -->
      <section id="cards" class="portal-section">
        <div class="section-head split">
          <div>
            <div class="section-eyebrow">
              <span class="sec-num">02</span>
              <span class="sec-en">VELVET STATIONERY WALL</span>
            </div>
            <h2>恋爱卡片墙</h2>
            <p>珍藏旅人寄出的公开情书与温柔碎语，支持按风格筛选、关键词检索与一键复制心动文案。</p>
          </div>

          <div class="section-tools">
            <div class="section-search">
              <svg viewBox="0 0 24 24" class="search-icon" aria-hidden="true">
                <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="1.7" />
                <path d="m20 20-3.8-3.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
              </svg>
              <input
                v-model.trim="cardKeyword"
                type="text"
                placeholder="搜索情话、收件人或署名..."
                aria-label="搜索恋爱卡片"
              />
            </div>
            <button
              v-if="siteInfo.allowPublicCardSubmit"
              type="button"
              class="section-compose-btn"
              @click="composerOpen = true"
            >
              ＋ 写一封信
            </button>
          </div>
        </div>

        <div class="filter-bar">
          <div class="filter-group">
            <button
              v-for="opt in cardStyleOptions"
              :key="opt.value"
              type="button"
              class="chip-btn"
              :class="{ active: selectedCardStyle === opt.value }"
              @click="selectedCardStyle = opt.value"
            >
              {{ opt.label }}
            </button>
          </div>

          <div class="sort-group">
            <button
              type="button"
              class="sort-btn"
              :class="{ active: cardSort === 'likes' }"
              @click="cardSort = 'likes'"
            >
              最受欢迎
            </button>
            <button
              type="button"
              class="sort-btn"
              :class="{ active: cardSort === 'latest' }"
              @click="cardSort = 'latest'"
            >
              最新寄出
            </button>
          </div>
        </div>

        <div v-if="loading" class="skeleton-grid">
          <div v-for="n in 3" :key="n" class="skeleton-card"></div>
        </div>

        <div v-else-if="filteredCards.length === 0" class="empty-state">
          <p>没有找到匹配的恋爱卡片，换个关键词或风格看看吧。</p>
          <button type="button" class="reset-btn" @click="resetCardFilters">重置筛选</button>
        </div>

        <div v-else class="cards-grid">
          <article
            v-for="card in filteredCards"
            :key="card.id"
            class="love-card-item"
            :style="{ '--card-accent': card.backgroundColor || '#E86A92' }"
            @click="openCardDetail(card)"
          >
            <span class="quote-ornament" aria-hidden="true">“</span>
            <div class="card-top">
              <span class="card-to">DEAR · {{ card.recipientName || '远方的你' }}</span>
              <span class="card-style-tag">{{ getCardStyleLabel(card.cardStyle) }}</span>
            </div>

            <p class="card-body">{{ card.content }}</p>

            <div class="card-footer">
              <span class="card-sender">
                <i class="seal-dot"></i>
                {{ card.senderName }}
              </span>
              <div class="card-actions">
                <span class="stat-pill">
                  <svg viewBox="0 0 24 24" class="ico-sm" aria-hidden="true">
                    <path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12Z" fill="none" stroke="currentColor" stroke-width="1.7" />
                    <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.7" />
                  </svg>
                  {{ card.viewCount }}
                </span>
                <button
                  type="button"
                  class="like-btn"
                  :class="{ liked: likedCardIds.has(card.id) }"
                  @click.stop="handleLikeCard(card)"
                >
                  <svg viewBox="0 0 24 24" class="ico-sm" aria-hidden="true">
                    <path
                      d="M12 20.5 4.8 13.7a4.9 4.9 0 0 1 6.9-6.9L12 7.1l.3-.3a4.9 4.9 0 0 1 6.9 6.9L12 20.5Z"
                      :fill="likedCardIds.has(card.id) ? 'currentColor' : 'none'"
                      stroke="currentColor"
                      stroke-width="1.7"
                      stroke-linejoin="round"
                    />
                  </svg>
                  <span>{{ card.likeCount }}</span>
                </button>
              </div>
            </div>
          </article>
        </div>
      </section>

      <div class="editorial-divider" aria-hidden="true"><span>✦</span></div>

      <!-- Section 3: Midnight Speakeasy Tasting Menu -->
      <section id="cocktails" class="portal-section">
        <div class="section-head split">
          <div>
            <div class="section-eyebrow">
              <span class="sec-num">03</span>
              <span class="sec-en">SPEAKEASY TASTING MENU</span>
            </div>
            <h2>微醺酒馆 · 特调酒单</h2>
            <p>每一杯特调都记录着独一无二的基酒风骨与配料比例。点击酒杯即可打开完整调酒手记。</p>
          </div>

          <div class="section-tools">
            <div class="section-search">
              <svg viewBox="0 0 24 24" class="search-icon" aria-hidden="true">
                <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="1.7" />
                <path d="m20 20-3.8-3.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
              </svg>
              <input
                v-model.trim="cocktailKeyword"
                type="text"
                placeholder="搜索酒名、风味描述或配料..."
                aria-label="搜索特调鸡尾酒"
              />
            </div>
            <button type="button" class="section-matcher-btn" @click="matcherOpen = true">
              ✦ 情绪匹配特调
            </button>
          </div>
        </div>

        <div class="filter-bar">
          <div class="filter-group">
            <button
              type="button"
              class="chip-btn"
              :class="{ active: selectedBaseId === 0 }"
              @click="selectedBaseId = 0"
            >
              全部基酒
            </button>
            <button
              v-for="base in bases"
              :key="base.id"
              type="button"
              class="chip-btn"
              :class="{ active: selectedBaseId === base.id }"
              @click="selectedBaseId = base.id"
            >
              <i class="spirit-dot" :style="{ background: base.color }"></i>
              {{ base.name }}
            </button>
          </div>

          <div class="sort-group">
            <button
              type="button"
              class="sort-btn"
              :class="{ active: cocktailSort === 'likes' }"
              @click="cocktailSort = 'likes'"
            >
              人气最高
            </button>
            <button
              type="button"
              class="sort-btn"
              :class="{ active: cocktailSort === 'latest' }"
              @click="cocktailSort = 'latest'"
            >
              最新调制
            </button>
            <button
              type="button"
              class="sort-btn"
              :class="{ active: cocktailSort === 'abv' }"
              @click="cocktailSort = 'abv'"
            >
              酒精度
            </button>
          </div>
        </div>

        <div v-if="loading" class="skeleton-grid">
          <div v-for="n in 3" :key="n" class="skeleton-card tall"></div>
        </div>

        <div v-else-if="filteredCocktails.length === 0" class="empty-state">
          <p>该筛选条件下暂无公开特调，试试查看全部酒单。</p>
          <button type="button" class="reset-btn" @click="resetCocktailFilters">查看全部特调</button>
        </div>

        <div v-else class="cocktails-grid">
          <article
            v-for="drink in filteredCocktails"
            :key="drink.id"
            class="cocktail-card"
            :style="{ '--drink-accent': drink.baseColor || '#E6B87D' }"
            @click="openCocktailDetail(drink)"
          >
            <div class="cocktail-visual">
              <img
                v-if="drink.imageUrl"
                :src="resolveAssetUrl(drink.imageUrl)"
                :alt="drink.name"
                loading="lazy"
              />
              <div v-else class="cocktail-art-fallback">
                <div class="art-halo"></div>
                <div class="art-glass-svg">
                  <CocktailGlassArt :base-en="drink.baseNameEn" :color="drink.baseColor" :uid="`grid-${drink.id}`" />
                </div>
                <span class="art-caption">{{ drink.baseNameEn }} Signature</span>
              </div>

              <span class="abv-badge">{{ drink.baseName }} · {{ drink.alcoholContent }}% ABV</span>
              <span v-if="drink.pairedCard" class="paired-pill">♥ 含相伴信笺</span>
            </div>

            <div class="cocktail-content">
              <div class="cocktail-title-row">
                <h3>{{ drink.name }}</h3>
                <span class="creator-tag">by {{ drink.creatorName }}</span>
              </div>

              <p class="cocktail-desc">{{ drink.description || '一杯在深夜星河下缓缓绽放的微醺特调。' }}</p>

              <div v-if="drink.ingredients.length" class="ingredient-chips">
                <span v-for="ing in drink.ingredients.slice(0, 4)" :key="`${drink.id}-${ing.id}`">
                  {{ ing.name }} · {{ ing.amount }}{{ ing.unit }}
                </span>
              </div>

              <div class="cocktail-footer">
                <span class="stat-pill">
                  <svg viewBox="0 0 24 24" class="ico-sm" aria-hidden="true">
                    <path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12Z" fill="none" stroke="currentColor" stroke-width="1.7" />
                    <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.7" />
                  </svg>
                  {{ drink.viewCount }} 次品鉴
                </span>
                <button
                  type="button"
                  class="like-btn"
                  :class="{ liked: likedCocktailIds.has(drink.id) }"
                  @click.stop="handleLikeCocktail(drink)"
                >
                  <svg viewBox="0 0 24 24" class="ico-sm" aria-hidden="true">
                    <path
                      d="M12 20.5 4.8 13.7a4.9 4.9 0 0 1 6.9-6.9L12 7.1l.3-.3a4.9 4.9 0 0 1 6.9 6.9L12 20.5Z"
                      :fill="likedCocktailIds.has(drink.id) ? 'currentColor' : 'none'"
                      stroke="currentColor"
                      stroke-width="1.7"
                      stroke-linejoin="round"
                    />
                  </svg>
                  <span>{{ drink.likeCount }}</span>
                </button>
              </div>
            </div>
          </article>
        </div>
      </section>

      <div class="editorial-divider" aria-hidden="true"><span>✦</span></div>

      <!-- Section 4: Cellar Spirits Atlas -->
      <section id="spirits" class="portal-section">
        <div class="section-head">
          <div class="section-eyebrow">
            <span class="sec-num">04</span>
            <span class="sec-en">CELLAR SPIRITS ATLAS</span>
          </div>
          <h2>基酒风味图鉴</h2>
          <p>六大经典烈酒基酒构成微醺酒馆的灵魂风味。点击任意馆藏基酒即可定位相关特调酒单。</p>
        </div>

        <div class="spirits-grid">
          <article
            v-for="(base, idx) in bases"
            :key="base.id"
            class="spirit-card"
            :style="{ '--spirit-color': base.color }"
            @click="selectSpiritAndScroll(base.id)"
          >
            <div class="spirit-meta-top">
              <span class="spirit-no">NO. 0{{ idx + 1 }}</span>
              <span class="spirit-abv">{{ base.alcoholContent }}° ABV</span>
            </div>

            <div class="spirit-head">
              <div class="spirit-swatch"></div>
              <div>
                <h3>{{ base.name }}</h3>
                <span class="spirit-en">{{ base.nameEn }}</span>
              </div>
            </div>

            <p class="spirit-desc">{{ base.description }}</p>

            <div class="abv-meter">
              <div class="abv-bar" :style="{ width: `${Math.min(100, (base.alcoholContent / 60) * 100)}%` }"></div>
            </div>

            <div class="spirit-foot">
              <span>{{ countCocktailsByBase(base.id) }} 款馆藏特调</span>
              <span class="spirit-link">定位酒单 →</span>
            </div>
          </article>
        </div>
      </section>
    </main>

    <!-- Salon Footer -->
    <footer class="portal-footer">
      <div class="footer-inner">
        <div class="footer-brand">
          <div class="brand-row">
            <img src="@/assets/logo.svg" alt="LoveLounge" />
            <strong>{{ siteInfo.name }} · 恋与酒歌</strong>
          </div>
          <p>把心跳写成星光，把故事调成微醺。免登录公开访问，随时分享给想念的人。</p>
        </div>

        <div class="footer-links">
          <a v-for="nav in navItems" :key="nav.id" :href="`#${nav.id}`" @click.prevent="scrollTo(nav.id)">
            {{ nav.label }}
          </a>
        </div>
      </div>

      <div class="footer-bottom">
        <span>© 2026 LoveLounge Salon · Powered by Cloudflare Pages, Workers, D1, KV &amp; R2</span>
      </div>
    </footer>

    <!-- Bespoke Glass Modal: Love Card Stationery Sheet -->
    <transition name="modal-fade">
      <div
        v-if="activeCard"
        class="modal-backdrop"
        role="dialog"
        aria-modal="true"
        @click.self="closeModals"
      >
        <div class="modal-panel">
          <button type="button" class="modal-close" aria-label="关闭" @click="closeModals">×</button>

          <div
            class="letter-sheet"
            :style="{ '--sheet-color': activeCard.backgroundColor || '#E86A92' }"
          >
            <div class="sheet-inner-border">
              <div class="sheet-top">
                <span class="sheet-to">DEAR · {{ activeCard.recipientName || '远方的你' }}</span>
                <span class="sheet-style">{{ getCardStyleLabel(activeCard.cardStyle) }}</span>
              </div>
              <p class="sheet-content">“{{ activeCard.content }}”</p>
              <div class="sheet-sign">
                <span>—— {{ activeCard.senderName }}</span>
                <small v-if="activeCard.createTime">{{ formatDate(activeCard.createTime) }}</small>
              </div>
            </div>
          </div>

          <div
            v-if="activeCard.pairedCocktail"
            class="paired-banner cocktail-link"
            @click="jumpToCocktailById(activeCard.pairedCocktail.id)"
          >
            <div>
              <span class="paired-eyebrow">PAIRING POUR · 佐酒推荐</span>
              <strong>{{ activeCard.pairedCocktail.name }}</strong>
              <small>（{{ activeCard.pairedCocktail.baseName }}特调）</small>
            </div>
            <span class="paired-arrow">品鉴配方 →</span>
          </div>

          <div class="modal-actions">
            <span class="modal-views">{{ activeCard.viewCount }} 次浏览</span>
            <div class="modal-btns">
              <button
                type="button"
                class="modal-btn poster"
                :disabled="exportingPoster"
                @click="handleDownloadCardPoster(activeCard)"
              >
                {{ exportingPoster ? '绘制中...' : '保存明信片' }}
              </button>
              <button type="button" class="modal-btn" @click="copyShareLink('card', activeCard.id)">
                分享链接
              </button>
              <button type="button" class="modal-btn" @click="copyCardQuote(activeCard)">
                复制情话
              </button>
              <button
                type="button"
                class="modal-btn heart"
                :class="{ liked: likedCardIds.has(activeCard.id) }"
                @click="handleLikeCard(activeCard)"
              >
                <svg viewBox="0 0 24 24" class="ico-sm" aria-hidden="true">
                  <path
                    d="M12 20.5 4.8 13.7a4.9 4.9 0 0 1 6.9-6.9L12 7.1l.3-.3a4.9 4.9 0 0 1 6.9 6.9L12 20.5Z"
                    :fill="likedCardIds.has(activeCard.id) ? 'currentColor' : 'none'"
                    stroke="currentColor"
                    stroke-width="1.7"
                    stroke-linejoin="round"
                  />
                </svg>
                <span>{{ activeCard.likeCount }}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </transition>

    <!-- Bespoke Glass Modal: Bartender's Tasting Sheet -->
    <transition name="modal-fade">
      <div
        v-if="activeCocktail"
        class="modal-backdrop"
        role="dialog"
        aria-modal="true"
        @click.self="closeModals"
      >
        <div class="modal-panel wide">
          <button type="button" class="modal-close" aria-label="关闭" @click="closeModals">×</button>

          <div class="cocktail-modal-hero" :style="{ '--drink-accent': activeCocktail.baseColor || '#E6B87D' }">
            <img
              v-if="activeCocktail.imageUrl"
              :src="resolveAssetUrl(activeCocktail.imageUrl)"
              :alt="activeCocktail.name"
            />
            <div v-else class="cocktail-modal-art">
              <div class="art-glass-svg">
                <CocktailGlassArt
                  :base-en="activeCocktail.baseNameEn"
                  :color="activeCocktail.baseColor"
                  :uid="`modal-${activeCocktail.id}`"
                />
              </div>
            </div>
            <div class="cocktail-modal-head">
              <span class="modal-base-pill">
                {{ activeCocktail.baseName }} · {{ activeCocktail.baseNameEn }} · {{ activeCocktail.alcoholContent }}% ABV
              </span>
              <h2>{{ activeCocktail.name }}</h2>
              <p class="modal-creator">调酒师：{{ activeCocktail.creatorName }}</p>
            </div>
          </div>

          <p class="modal-desc">{{ activeCocktail.description || '一杯在深夜星河下缓缓绽放的微醺特调。' }}</p>

          <div class="recipe-box">
            <div class="recipe-head">
              <h4>特调配方手记</h4>
              <span>RECIPE PROPORTIONS</span>
            </div>
            <ul v-if="activeCocktail.ingredients.length" class="recipe-list">
              <li>
                <span class="ing-name">基酒 · {{ activeCocktail.baseName }}</span>
                <span class="ing-dots"></span>
                <span class="ing-amount">{{ activeCocktail.alcoholContent }}% ABV</span>
              </li>
              <li v-for="ing in activeCocktail.ingredients" :key="ing.id">
                <span class="ing-name">{{ ing.name }}</span>
                <span class="ing-dots"></span>
                <span class="ing-amount">{{ ing.amount }} {{ ing.unit }}</span>
              </li>
            </ul>
            <p v-else class="recipe-empty">纯饮基酒风味，建议搭配大块老冰慢品。</p>
          </div>

          <div
            v-if="activeCocktail.pairedCard"
            class="paired-banner letter-link"
            :style="{ '--pair-accent': activeCocktail.pairedCard.backgroundColor || '#E86A92' }"
            @click="jumpToCardById(activeCocktail.pairedCard.id)"
          >
            <div class="paired-letter-copy">
              <span class="paired-eyebrow">
                ♥ COMPANION LETTER · 与这杯酒相伴的信笺（致 {{ activeCocktail.pairedCard.recipientName || '远方的你' }}）
              </span>
              <p>“{{ activeCocktail.pairedCard.excerpt }}”</p>
            </div>
            <span class="paired-arrow">展信细读 →</span>
          </div>

          <div class="modal-actions">
            <span class="modal-views">{{ activeCocktail.viewCount }} 次品鉴</span>
            <div class="modal-btns">
              <button
                type="button"
                class="modal-btn poster"
                :disabled="exportingPoster"
                @click="handleDownloadCocktailPoster(activeCocktail)"
              >
                {{ exportingPoster ? '绘制中...' : '保存酒单海报' }}
              </button>
              <button type="button" class="modal-btn" @click="copyShareLink('cocktail', activeCocktail.id)">
                复制酒单链接
              </button>
              <button
                type="button"
                class="modal-btn heart"
                :class="{ liked: likedCocktailIds.has(activeCocktail.id) }"
                @click="handleLikeCocktail(activeCocktail)"
              >
                <svg viewBox="0 0 24 24" class="ico-sm" aria-hidden="true">
                  <path
                    d="M12 20.5 4.8 13.7a4.9 4.9 0 0 1 6.9-6.9L12 7.1l.3-.3a4.9 4.9 0 0 1 6.9 6.9L12 20.5Z"
                    :fill="likedCocktailIds.has(activeCocktail.id) ? 'currentColor' : 'none'"
                    stroke="currentColor"
                    stroke-width="1.7"
                    stroke-linejoin="round"
                  />
                </svg>
                <span>{{ activeCocktail.likeCount }}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </transition>

    <!-- Zero-Login Guest Love Letter Composer -->
    <SubmitLetterModal
      :open="composerOpen"
      :auto-approve="siteInfo.publicCardAutoApprove"
      @close="composerOpen = false"
      @submitted="handleLetterSubmitted"
    />

    <!-- Interactive Midnight Sommelier Mood Matcher -->
    <MoodMatcherModal
      :open="matcherOpen"
      @close="matcherOpen = false"
      @open-cocktail="handleMatcherOpenCocktail"
      @open-card="handleMatcherOpenCard"
      @download-cocktail-poster="handleDownloadCocktailPoster"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import PublicGalaxyCanvas from '@/components/PublicGalaxyCanvas.vue'
import CocktailGlassArt from '@/components/CocktailGlassArt.vue'
import SubmitLetterModal from '@/components/SubmitLetterModal.vue'
import MoodMatcherModal from '@/components/MoodMatcherModal.vue'
import { downloadCocktailPoster, downloadLoveCardPoster } from '@/utils/poster'
import {
  getPortalOverview,
  likePublicCocktail,
  likePublicLoveCard,
  recordPublicCocktailView,
  recordPublicLoveCardView,
  resolveAssetUrl,
  type CocktailBase,
  type PortalSiteInfo,
  type PortalStats,
  type PublicCocktailCreation,
  type PublicLoveCard,
  type PublicLoveCardSubmitResponse
} from '@/api/portal'

const navItems = [
  { id: 'galaxy', label: '星河漫游' },
  { id: 'cards', label: '恋爱卡片墙' },
  { id: 'cocktails', label: '微醺酒单' },
  { id: 'spirits', label: '基酒图鉴' }
] as const

const loading = ref(true)
const loadError = ref('')
const isScrolled = ref(false)
const scrollProgress = ref(0)
const activeSection = ref<string>('galaxy')
const mobileMenuOpen = ref(false)
const composerOpen = ref(false)
const matcherOpen = ref(false)
const exportingPoster = ref(false)

const toast = reactive({
  visible: false,
  text: '',
  type: 'success' as 'success' | 'warn'
})
let toastTimer: number | undefined

function showToast(text: string, type: 'success' | 'warn' = 'success') {
  toast.text = text
  toast.type = type
  toast.visible = true
  window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => {
    toast.visible = false
  }, 2600)
}

const siteInfo = ref<PortalSiteInfo>({
  name: 'LoveLounge',
  description: '恋与酒歌 - 运行于 Cloudflare 边缘网络的浪漫星河与微醺酒馆。',
  allowPublicCardSubmit: true,
  publicCardAutoApprove: true
})

const stats = ref<PortalStats>({
  loveCardCount: 0,
  cocktailCount: 0,
  totalLikes: 0,
  totalViews: 0,
  baseCount: 0
})

const loveCards = ref<PublicLoveCard[]>([])
const cocktails = ref<PublicCocktailCreation[]>([])
const bases = ref<CocktailBase[]>([])

// Filters
const cardKeyword = ref('')
const selectedCardStyle = ref<string>('all')
const cardSort = ref<'likes' | 'latest'>('likes')
const cocktailKeyword = ref('')
const selectedBaseId = ref<number>(0)
const cocktailSort = ref<'likes' | 'latest' | 'abv'>('likes')

const cardStyleOptions = [
  { label: '全部风格', value: 'all' },
  { label: '浪漫', value: 'romantic' },
  { label: '优雅', value: 'elegant' },
  { label: '可爱', value: 'cute' },
  { label: '简约', value: 'simple' }
]

const LIKED_CARDS_KEY = 'll_public_liked_cards'
const LIKED_COCKTAILS_KEY = 'll_public_liked_cocktails'

function loadIdSet(storageKey: string): Set<number> {
  try {
    const raw = localStorage.getItem(storageKey)
    if (!raw) return new Set()
    const parsed = JSON.parse(raw)
    return new Set(Array.isArray(parsed) ? parsed.map(Number) : [])
  } catch {
    return new Set()
  }
}

function saveIdSet(storageKey: string, ids: Set<number>) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(Array.from(ids)))
  } catch {
    // Ignore private mode errors
  }
}

const likedCardIds = ref<Set<number>>(loadIdSet(LIKED_CARDS_KEY))
const likedCocktailIds = ref<Set<number>>(loadIdSet(LIKED_COCKTAILS_KEY))

const activeCard = ref<PublicLoveCard | null>(null)
const activeCocktail = ref<PublicCocktailCreation | null>(null)

const featuredCard = computed(() => loveCards.value[0] || null)
const featuredCocktail = computed(() => cocktails.value[0] || null)

const filteredCards = computed(() => {
  const kw = cardKeyword.value.toLowerCase()
  const list = loveCards.value.filter((card) => {
    if (selectedCardStyle.value !== 'all' && card.cardStyle !== selectedCardStyle.value) {
      return false
    }
    if (!kw) return true
    return (
      card.content.toLowerCase().includes(kw) ||
      card.recipientName.toLowerCase().includes(kw) ||
      card.senderName.toLowerCase().includes(kw)
    )
  })

  return [...list].sort((a, b) => {
    if (cardSort.value === 'latest') {
      return b.createTime.localeCompare(a.createTime) || b.id - a.id
    }
    return b.likeCount - a.likeCount || b.id - a.id
  })
})

const filteredCocktails = computed(() => {
  const kw = cocktailKeyword.value.toLowerCase()
  const list = cocktails.value.filter((drink) => {
    if (selectedBaseId.value && drink.baseId !== selectedBaseId.value) {
      return false
    }
    if (!kw) return true
    return (
      drink.name.toLowerCase().includes(kw) ||
      drink.description.toLowerCase().includes(kw) ||
      drink.baseName.toLowerCase().includes(kw) ||
      drink.ingredients.some((i) => (i.name || '').toLowerCase().includes(kw))
    )
  })

  return [...list].sort((a, b) => {
    if (cocktailSort.value === 'latest') {
      return b.createTime.localeCompare(a.createTime) || b.id - a.id
    }
    if (cocktailSort.value === 'abv') {
      return a.alcoholContent - b.alcoholContent || b.likeCount - a.likeCount
    }
    return b.likeCount - a.likeCount || b.id - a.id
  })
})

function getCardStyleLabel(style: string): string {
  const map: Record<string, string> = {
    romantic: '浪漫',
    elegant: '优雅',
    cute: '可爱',
    simple: '简约'
  }
  return map[style] || '浪漫'
}

function formatDate(raw: string): string {
  return raw ? raw.slice(0, 10) : ''
}

function syncShareQuery(kind: 'card' | 'cocktail' | null, id?: number) {
  const url = new URL(window.location.href)
  url.searchParams.delete('card')
  url.searchParams.delete('cocktail')
  if (kind && id) {
    url.searchParams.set(kind, String(id))
  }
  window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`)
}

function drawSerendipity() {
  const pool: Array<{ kind: 'card'; item: PublicLoveCard } | { kind: 'cocktail'; item: PublicCocktailCreation }> = [
    ...loveCards.value.map((item) => ({ kind: 'card' as const, item })),
    ...cocktails.value.map((item) => ({ kind: 'cocktail' as const, item }))
  ]
  if (pool.length === 0) {
    showToast('星河正在加载中，请稍候片刻', 'warn')
    return
  }
  const pick = pool[Math.floor(Math.random() * pool.length)]
  if (pick.kind === 'card') {
    openCardDetail(pick.item)
    showToast('星河为你拾起一封随机信笺 ✦')
  } else {
    openCocktailDetail(pick.item)
    showToast(`今晚的盲盒微醺特调：${pick.item.name} ✦`)
  }
}

function handleLetterSubmitted(res: PublicLoveCardSubmitResponse) {
  composerOpen.value = false
  if (res.published && res.card) {
    loveCards.value = [res.card, ...loveCards.value]
    stats.value.loveCardCount += 1
    cardSort.value = 'latest'
    showToast('你的星空信笺已点亮并飞入星河 ♥')
    scrollTo('cards')
  } else {
    showToast('信笺已封缄送达，等待策展人审核后点亮星河 ✦')
  }
}

async function copyShareLink(kind: 'card' | 'cocktail', id: number) {
  const url = new URL(window.location.href)
  url.searchParams.delete('card')
  url.searchParams.delete('cocktail')
  url.searchParams.set(kind, String(id))
  try {
    await navigator.clipboard.writeText(url.toString())
    showToast('已复制专属直达链接，发给想念的人吧 ✦')
  } catch {
    showToast('复制失败，请直接复制浏览器地址栏', 'warn')
  }
}

function countCocktailsByBase(baseId: number): number {
  return cocktails.value.filter((c) => c.baseId === baseId).length
}

function scrollTo(id: string) {
  mobileMenuOpen.value = false
  if (id === 'top') {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    return
  }
  const el = document.getElementById(id)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

function selectSpiritAndScroll(baseId: number) {
  selectedBaseId.value = baseId
  scrollTo('cocktails')
}

function resetCardFilters() {
  cardKeyword.value = ''
  selectedCardStyle.value = 'all'
}

function resetCocktailFilters() {
  cocktailKeyword.value = ''
  selectedBaseId.value = 0
}

function openCardDetail(card: PublicLoveCard) {
  activeCocktail.value = null
  activeCard.value = card
  syncShareQuery('card', card.id)
  card.viewCount += 1
  stats.value.totalViews += 1
  recordPublicLoveCardView(card.id)
}

function openCocktailDetail(drink: PublicCocktailCreation) {
  activeCard.value = null
  activeCocktail.value = drink
  syncShareQuery('cocktail', drink.id)
  drink.viewCount += 1
  stats.value.totalViews += 1
  recordPublicCocktailView(drink.id)
}

function closeModals() {
  activeCard.value = null
  activeCocktail.value = null
  composerOpen.value = false
  matcherOpen.value = false
  syncShareQuery(null)
}

function jumpToCardById(cardId: number) {
  const target = loveCards.value.find((c) => c.id === cardId)
  if (target) {
    openCardDetail(target)
  } else {
    showToast('未在当前公开列表中找到该信笺', 'warn')
  }
}

function jumpToCocktailById(cocktailId: number) {
  const target = cocktails.value.find((c) => c.id === cocktailId)
  if (target) {
    openCocktailDetail(target)
  } else {
    showToast('未在当前公开酒单中找到该特调', 'warn')
  }
}

function handleMatcherOpenCocktail(drink: PublicCocktailCreation) {
  matcherOpen.value = false
  const local = cocktails.value.find((c) => c.id === drink.id) || drink
  openCocktailDetail(local)
}

function handleMatcherOpenCard(card: PublicLoveCard) {
  matcherOpen.value = false
  const local = loveCards.value.find((c) => c.id === card.id) || card
  openCardDetail(local)
}

async function handleDownloadCardPoster(card: PublicLoveCard) {
  if (exportingPoster.value) return
  exportingPoster.value = true
  try {
    await downloadLoveCardPoster(card, siteInfo.value.name)
    showToast('丝绒明信片海报已保存为 PNG ✦')
  } catch (err) {
    showToast(err instanceof Error ? err.message : '海报保存失败', 'warn')
  } finally {
    exportingPoster.value = false
  }
}

async function handleDownloadCocktailPoster(drink: PublicCocktailCreation) {
  if (exportingPoster.value) return
  exportingPoster.value = true
  try {
    await downloadCocktailPoster(drink, siteInfo.value.name, resolveAssetUrl(drink.imageUrl))
    showToast('微醺酒单海报已保存为 PNG ✦')
  } catch (err) {
    showToast(err instanceof Error ? err.message : '海报保存失败', 'warn')
  } finally {
    exportingPoster.value = false
  }
}

async function handleLikeCard(card: PublicLoveCard) {
  try {
    const res = await likePublicLoveCard(card.id)
    const nextLikes = res.likeCount ?? card.likeCount + 1
    const delta = Math.max(0, nextLikes - card.likeCount)
    card.likeCount = nextLikes
    stats.value.totalLikes += delta
    const nextSet = new Set(likedCardIds.value)
    nextSet.add(card.id)
    likedCardIds.value = nextSet
    saveIdSet(LIKED_CARDS_KEY, nextSet)
    showToast('已送出一颗心动 ♥')
  } catch (err) {
    showToast(err instanceof Error ? err.message : '点赞失败，请稍后重试', 'warn')
  }
}

async function handleLikeCocktail(drink: PublicCocktailCreation) {
  try {
    const res = await likePublicCocktail(drink.id)
    const nextLikes = res.likeCount ?? drink.likeCount + 1
    const delta = Math.max(0, nextLikes - drink.likeCount)
    drink.likeCount = nextLikes
    stats.value.totalLikes += delta
    const nextSet = new Set(likedCocktailIds.value)
    nextSet.add(drink.id)
    likedCocktailIds.value = nextSet
    saveIdSet(LIKED_COCKTAILS_KEY, nextSet)
    showToast('已为这杯特调点赞 ✦')
  } catch (err) {
    showToast(err instanceof Error ? err.message : '点赞失败，请稍后重试', 'warn')
  }
}

async function copyCardQuote(card: PublicLoveCard) {
  const text = `${card.recipientName ? `To ${card.recipientName}：` : ''}${card.content} —— ${card.senderName}`
  try {
    await navigator.clipboard.writeText(text)
    showToast('已复制浪漫寄语到剪贴板')
  } catch {
    showToast('复制失败，请手动选中复制', 'warn')
  }
}

async function fetchPortal() {
  loading.value = true
  loadError.value = ''
  try {
    const data = await getPortalOverview()
    siteInfo.value = {
      ...data.site,
      allowPublicCardSubmit: data.site.allowPublicCardSubmit ?? true,
      publicCardAutoApprove: data.site.publicCardAutoApprove ?? true
    }
    stats.value = data.stats
    loveCards.value = data.loveCards || []
    cocktails.value = data.cocktails || []
    bases.value = data.bases || []

    // Auto-open deep-linked ?card=ID or ?cocktail=ID
    const params = new URLSearchParams(window.location.search)
    const cardId = Number(params.get('card'))
    const cocktailId = Number(params.get('cocktail'))
    if (cardId) {
      const target = loveCards.value.find((c) => c.id === cardId)
      if (target) openCardDetail(target)
    } else if (cocktailId) {
      const target = cocktails.value.find((c) => c.id === cocktailId)
      if (target) openCocktailDetail(target)
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : '加载门户数据失败'
    loadError.value = msg
    showToast(msg, 'warn')
  } finally {
    loading.value = false
  }
}

function handleScroll() {
  const y = window.scrollY
  isScrolled.value = y > 24
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
  scrollProgress.value = Math.min(1, Math.max(0, y / maxScroll))

  // Scroll-spy active section
  for (const item of [...navItems].reverse()) {
    const el = document.getElementById(item.id)
    if (el && el.getBoundingClientRect().top <= 160) {
      activeSection.value = item.id
      break
    }
  }
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    closeModals()
  }
}

onMounted(() => {
  fetchPortal()
  window.addEventListener('scroll', handleScroll, { passive: true })
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.clearTimeout(toastTimer)
  window.removeEventListener('scroll', handleScroll)
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<style lang="scss" scoped>
$serif: 'Noto Serif SC', 'Songti SC', Georgia, serif;
$display-en: 'Cormorant Garamond', Georgia, serif;
$rose: #e86a92;
$rose-soft: #f59bb8;
$champagne: #e6b87d;
$plum: #a78bfa;
$obsidian: #09080f;
$ivory: #f5efe6;
$muted: #a69eb5;

.portal-page {
  position: relative;
  min-height: 100vh;
  background: $obsidian;
  color: $ivory;
  overflow-x: hidden;
}

.scroll-progress {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  transform-origin: left center;
  background: linear-gradient(90deg, $champagne, $rose, $plum);
  z-index: 250;
  pointer-events: none;
}

.ico {
  width: 15px;
  height: 15px;
}

.ico-sm {
  width: 14px;
  height: 14px;
}

.ico-lg {
  width: 20px;
  height: 20px;
}

// === Toast ===
.portal-toast {
  position: fixed;
  top: 86px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 300;
  padding: 10px 22px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 500;
  color: $ivory;
  background: rgba(18, 16, 28, 0.95);
  backdrop-filter: blur(16px);
  border: 1px solid rgba($champagne, 0.48);
  box-shadow: 0 14px 36px rgba(0, 0, 0, 0.55);

  &.warn {
    border-color: rgba($rose, 0.65);
    color: #ffd5e3;
  }
}

.toast-pop-enter-active,
.toast-pop-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.toast-pop-enter-from,
.toast-pop-leave-to {
  opacity: 0;
  transform: translate(-50%, -10px);
}

// === Velvet Backdrop + Film Grain ===
.portal-backdrop {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  overflow: hidden;

  .nebula {
    position: absolute;
    border-radius: 50%;
    filter: blur(130px);
    opacity: 0.2;
  }

  .nebula-rose {
    width: 700px;
    height: 700px;
    top: -240px;
    right: -120px;
    background: radial-gradient(circle, $rose 0%, transparent 70%);
  }

  .nebula-champagne {
    width: 640px;
    height: 640px;
    top: 38%;
    left: -220px;
    background: radial-gradient(circle, $champagne 0%, transparent 70%);
    opacity: 0.14;
  }

  .nebula-plum {
    width: 560px;
    height: 560px;
    bottom: -200px;
    right: 12%;
    background: radial-gradient(circle, $plum 0%, transparent 70%);
    opacity: 0.16;
  }

  .star-grid {
    position: absolute;
    inset: 0;
    background-image: radial-gradient(rgba(230, 184, 125, 0.16) 1px, transparent 1px);
    background-size: 52px 52px;
    mask-image: radial-gradient(ellipse at 50% 18%, rgba(0, 0, 0, 0.72), transparent 76%);
  }

  .film-grain {
    position: absolute;
    inset: 0;
    opacity: 0.035;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
  }
}

// === Sticky Salon Navigation ===
.portal-nav {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
  transition: background 0.28s ease, border-color 0.28s ease, backdrop-filter 0.28s ease;
  border-bottom: 1px solid transparent;

  &.scrolled {
    background: rgba(11, 10, 18, 0.84);
    backdrop-filter: blur(22px);
    -webkit-backdrop-filter: blur(22px);
    border-bottom-color: rgba($champagne, 0.14);
  }
}

.nav-inner {
  max-width: 1240px;
  margin: 0 auto;
  height: 76px;
  padding: 0 28px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  color: $ivory;

  .brand-mark {
    width: 40px;
    height: 40px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(135deg, rgba($rose, 0.18), rgba($champagne, 0.16));
    border: 1px solid rgba($champagne, 0.3);

    img {
      width: 24px;
      height: 24px;
    }
  }

  .brand-text {
    display: flex;
    flex-direction: column;
    line-height: 1.18;

    strong {
      font-family: $display-en;
      font-size: 21px;
      font-weight: 600;
      letter-spacing: 0.6px;
    }

    small {
      font-size: 11px;
      color: rgba($champagne, 0.84);
      letter-spacing: 1.4px;
    }
  }
}

.nav-links {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba($champagne, 0.14);

  a {
    padding: 7px 16px;
    border-radius: 999px;
    color: rgba($ivory, 0.72);
    font-size: 13.5px;
    font-weight: 500;
    transition: all 0.22s ease;

    &:hover {
      color: #fff;
    }

    &.active {
      background: rgba($champagne, 0.15);
      color: $champagne;
    }
  }
}

.nav-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.nav-explore {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 18px;
  border-radius: 999px;
  border: 1px solid rgba($champagne, 0.42);
  background: linear-gradient(135deg, rgba($rose, 0.18), rgba($champagne, 0.14));
  color: $ivory;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.24s ease;

  &:hover {
    border-color: rgba($champagne, 0.78);
    transform: translateY(-1px);
    box-shadow: 0 8px 24px rgba($rose, 0.2);
  }
}

.mobile-menu-btn {
  display: none;
  width: 40px;
  height: 40px;
  border-radius: 10px;
  border: 1px solid rgba($champagne, 0.22);
  background: rgba(255, 255, 255, 0.04);
  color: $ivory;
  cursor: pointer;
}

.mobile-nav {
  display: flex;
  flex-direction: column;
  padding: 12px 24px 20px;
  background: rgba(13, 12, 22, 0.97);
  border-bottom: 1px solid rgba($champagne, 0.16);
  gap: 12px;

  a {
    color: rgba($ivory, 0.8);
    font-size: 15px;
    padding: 6px 0;

    &.active {
      color: $champagne;
    }
  }
}

// === Main Container ===
.portal-main {
  position: relative;
  z-index: 1;
  max-width: 1240px;
  margin: 0 auto;
  padding: 118px 28px 60px;
}

// === Editorial Divider ===
.editorial-divider {
  display: flex;
  align-items: center;
  gap: 16px;
  margin: 12px 0;
  color: rgba($champagne, 0.45);
  font-size: 12px;

  &::before,
  &::after {
    content: '';
    flex: 1;
    height: 1px;
    background: linear-gradient(90deg, transparent, rgba($champagne, 0.22), transparent);
  }
}

// === Hero ===
.hero-section {
  padding: 24px 0 72px;
}

.hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
  gap: 56px;
  align-items: center;
}

.hero-edition {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 6px 14px;
  border-radius: 999px;
  background: rgba($champagne, 0.06);
  border: 1px solid rgba($champagne, 0.22);
  font-size: 12px;
  color: rgba($ivory, 0.82);
  margin-bottom: 18px;

  .edition-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: $rose;
    box-shadow: 0 0 10px $rose;
  }

  .edition-en {
    letter-spacing: 1.6px;
    font-size: 11px;
    color: $champagne;
    font-weight: 600;
  }

  .edition-sep {
    color: rgba($champagne, 0.38);
  }
}

.hero-whisper {
  font-family: $display-en;
  font-style: italic;
  font-size: 20px;
  color: rgba($champagne, 0.85);
  letter-spacing: 0.6px;
  margin: 0 0 10px;
}

.hero-title {
  font-family: $serif;
  font-size: clamp(36px, 4.6vw, 56px);
  font-weight: 700;
  line-height: 1.24;
  margin: 0 0 22px;
  color: $ivory;

  .gradient-accent {
    background: linear-gradient(100deg, $rose-soft 0%, $champagne 58%, #f8e4c8 100%);
    background-clip: text;
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }
}

.hero-desc {
  font-size: 15.5px;
  line-height: 1.9;
  color: rgba($muted, 0.94);
  max-width: 540px;
  margin: 0 0 32px;
}

.hero-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  margin-bottom: 42px;
}

.btn-hero {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 14px 28px;
  border-radius: 999px;
  font-size: 14.5px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.25s ease;

  &.primary {
    border: 1px solid rgba($champagne, 0.35);
    color: #fff;
    background: linear-gradient(135deg, $rose 0%, #c8557c 55%, #b57c4b 100%);
    box-shadow: 0 12px 32px rgba($rose, 0.28);

    &:hover {
      transform: translateY(-2px);
      box-shadow: 0 16px 40px rgba($rose, 0.42);
    }
  }

  &.ghost {
    border: 1px solid rgba($champagne, 0.3);
    background: rgba($champagne, 0.05);
    color: $ivory;

    &:hover {
      background: rgba($champagne, 0.13);
      border-color: rgba($champagne, 0.6);
    }
  }
}

.hero-metrics {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 24px;
  padding: 18px 26px;
  border-radius: 18px;
  background: rgba(18, 16, 28, 0.72);
  border: 1px solid rgba($champagne, 0.16);
  backdrop-filter: blur(18px);

  .metric-item {
    display: flex;
    flex-direction: column;
    gap: 2px;

    strong {
      font-family: $display-en;
      font-size: 28px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      color: $ivory;
      line-height: 1.1;
    }

    span {
      font-size: 12px;
      color: rgba($muted, 0.88);
    }
  }

  .metric-divider {
    width: 1px;
    height: 30px;
    background: rgba($champagne, 0.16);
  }
}

// === Hero Right Showcase ===
.hero-showcase {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.showcase-card {
  position: relative;
  border-radius: 22px;
  background: linear-gradient(155deg, rgba(24, 20, 36, 0.88), rgba(14, 12, 22, 0.92));
  border: 1px solid rgba($champagne, 0.2);
  backdrop-filter: blur(22px);
  cursor: pointer;
  transition: transform 0.26s ease, border-color 0.26s ease, box-shadow 0.26s ease;
  overflow: hidden;

  &:hover {
    transform: translateY(-4px);
    border-color: rgba($champagne, 0.5);
    box-shadow: 0 24px 56px rgba(0, 0, 0, 0.56);
  }

  &.letter-preview {
    padding: 10px;
  }

  &.drink-preview {
    padding: 22px 24px;
  }
}

.inner-frame {
  padding: 20px 22px;
  border-radius: 15px;
  border: 1px solid color-mix(in srgb, var(--card-tint) 30%, rgba(230, 184, 125, 0.18));
  background: linear-gradient(
    145deg,
    color-mix(in srgb, var(--card-tint) 11%, transparent) 0%,
    transparent 65%
  );
}

.showcase-label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;

  .label-en {
    font-size: 10.5px;
    letter-spacing: 1.8px;
    color: rgba($champagne, 0.88);
    font-weight: 600;
  }

  .mini-stat {
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    color: $rose-soft;
  }
}

.wax-seal {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  color: #fff;
  background: radial-gradient(circle at 35% 30%, $rose, #9e2a50);
  box-shadow: 0 4px 12px rgba($rose, 0.4), inset 0 1px 2px rgba(255, 255, 255, 0.35);
}

.preview-recipient {
  font-size: 11.5px;
  letter-spacing: 1.5px;
  color: rgba($muted, 0.88);
  margin: 0 0 10px;
}

.preview-quote {
  font-family: $serif;
  font-size: 18.5px;
  line-height: 1.8;
  color: $ivory;
  margin: 0 0 16px;
}

.preview-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12.5px;
  color: rgba($muted, 0.85);

  .read-link {
    color: $champagne;
    font-weight: 500;
  }
}

.drink-preview-body {
  display: flex;
  gap: 16px;
  align-items: center;
}

.drink-mini-art {
  width: 78px;
  height: 78px;
  flex-shrink: 0;
  border-radius: 16px;
  background: radial-gradient(circle at 35% 30%, rgba($champagne, 0.16), rgba(11, 10, 18, 0.94));
  border: 1px solid rgba($champagne, 0.22);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  color: var(--drink-tint);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .mini-glass-svg {
    width: 52px;
    height: 52px;
  }
}

.drink-preview-info {
  min-width: 0;

  h3 {
    margin: 0 0 5px;
    font-size: 18px;
    font-family: $serif;
    color: $ivory;
  }

  p {
    margin: 0 0 10px;
    font-size: 13px;
    line-height: 1.6;
    color: rgba($muted, 0.86);
  }
}

.drink-preview-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;

  span {
    font-size: 11px;
    padding: 3px 9px;
    border-radius: 999px;
    background: rgba($champagne, 0.08);
    border: 1px solid rgba($champagne, 0.14);
    color: rgba($ivory, 0.82);
  }
}

// === Sections Common ===
.portal-section {
  padding: 58px 0;
  scroll-margin-top: 86px;
}

.section-head {
  margin-bottom: 30px;

  &.split {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    flex-wrap: wrap;
    gap: 20px;
  }

  .section-eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 10px;

    .sec-num {
      font-family: $display-en;
      font-style: italic;
      font-size: 16px;
      color: $rose-soft;
    }

    .sec-en {
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 2.4px;
      color: $champagne;
    }
  }

  h2 {
    font-family: $serif;
    font-size: clamp(26px, 3vw, 35px);
    font-weight: 700;
    margin: 0 0 10px;
    color: $ivory;
  }

  p {
    margin: 0;
    font-size: 14.5px;
    line-height: 1.75;
    color: rgba($muted, 0.88);
    max-width: 620px;
  }
}

.section-search {
  position: relative;
  width: 304px;
  max-width: 100%;

  .search-icon {
    position: absolute;
    left: 15px;
    top: 50%;
    transform: translateY(-50%);
    width: 15px;
    height: 15px;
    color: rgba($champagne, 0.72);
  }

  input {
    width: 100%;
    height: 42px;
    padding: 0 16px 0 40px;
    border-radius: 999px;
    border: 1px solid rgba($champagne, 0.2);
    background: rgba(18, 16, 28, 0.75);
    color: $ivory;
    font-size: 13.5px;
    outline: none;
    transition: border-color 0.2s ease, background 0.2s ease;

    &::placeholder {
      color: rgba($muted, 0.65);
    }

    &:focus {
      border-color: rgba($champagne, 0.58);
      background: rgba(24, 21, 38, 0.9);
    }
  }
}

.filter-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 26px;
}

.filter-group {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.chip-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 15px;
  border-radius: 999px;
  border: 1px solid rgba($champagne, 0.16);
  background: rgba(255, 255, 255, 0.025);
  color: rgba($ivory, 0.74);
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s ease;

  .spirit-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    display: inline-block;
    border: 1px solid rgba(255, 255, 255, 0.35);
  }

  &:hover {
    color: $ivory;
    border-color: rgba($champagne, 0.42);
  }

  &.active {
    background: rgba($rose, 0.18);
    border-color: rgba($rose, 0.65);
    color: #fff;
  }
}

.sort-group {
  display: inline-flex;
  padding: 3px;
  border-radius: 999px;
  background: rgba(18, 16, 28, 0.75);
  border: 1px solid rgba($champagne, 0.16);
}

.sort-btn {
  padding: 5px 14px;
  border-radius: 999px;
  border: none;
  background: transparent;
  color: rgba($muted, 0.82);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s ease;

  &.active {
    background: rgba($champagne, 0.18);
    color: $champagne;
  }
}

// === Stationery Love Cards Grid ===
.cards-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 22px;
}

.love-card-item {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 26px 24px 22px;
  min-height: 238px;
  border-radius: 20px;
  background: linear-gradient(
    160deg,
    color-mix(in srgb, var(--card-accent) 11%, rgba(20, 17, 32, 0.94)) 0%,
    rgba(13, 12, 22, 0.96) 100%
  );
  border: 1px solid rgba($champagne, 0.16);
  cursor: pointer;
  transition: transform 0.26s ease, border-color 0.26s ease, box-shadow 0.26s ease;
  overflow: hidden;

  &::after {
    content: '';
    position: absolute;
    inset: 8px;
    border-radius: 13px;
    border: 1px solid rgba($champagne, 0.08);
    pointer-events: none;
  }

  &:hover {
    transform: translateY(-4px);
    border-color: color-mix(in srgb, var(--card-accent) 55%, rgba(230, 184, 125, 0.4));
    box-shadow: 0 22px 46px rgba(0, 0, 0, 0.5);
  }
}

.quote-ornament {
  position: absolute;
  top: 12px;
  right: 22px;
  font-family: $display-en;
  font-size: 84px;
  line-height: 1;
  color: color-mix(in srgb, var(--card-accent) 18%, transparent);
  pointer-events: none;
  user-select: none;
}

.card-top {
  position: relative;
  z-index: 1;
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;

  .card-to {
    font-size: 11.5px;
    letter-spacing: 1.4px;
    font-weight: 600;
    color: rgba($champagne, 0.9);
  }

  .card-style-tag {
    font-size: 11px;
    padding: 2px 10px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba($champagne, 0.14);
    color: rgba($ivory, 0.8);
  }
}

.card-body {
  position: relative;
  z-index: 1;
  font-family: $serif;
  font-size: 16px;
  line-height: 1.9;
  color: rgba($ivory, 0.95);
  margin: 0 0 24px;
  display: -webkit-box;
  -webkit-line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-footer {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 14px;
  border-top: 1px solid rgba($champagne, 0.11);

  .card-sender {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    color: rgba($muted, 0.9);

    .seal-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--card-accent);
      box-shadow: 0 0 8px var(--card-accent);
    }
  }

  .card-actions {
    display: flex;
    align-items: center;
    gap: 10px;
  }
}

.stat-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: rgba($muted, 0.82);
}

.like-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 12px;
  border-radius: 999px;
  border: 1px solid rgba($champagne, 0.18);
  background: rgba(255, 255, 255, 0.04);
  color: rgba($ivory, 0.82);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    border-color: rgba($rose, 0.65);
    color: $rose-soft;
  }

  &.liked {
    background: rgba($rose, 0.2);
    border-color: rgba($rose, 0.72);
    color: $rose-soft;
  }
}

// === Speakeasy Cocktails Grid ===
.cocktails-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 24px;
}

.cocktail-card {
  display: flex;
  flex-direction: column;
  border-radius: 20px;
  overflow: hidden;
  background: linear-gradient(180deg, rgba(20, 17, 32, 0.9), rgba(13, 12, 22, 0.96));
  border: 1px solid rgba($champagne, 0.16);
  cursor: pointer;
  transition: transform 0.26s ease, border-color 0.26s ease, box-shadow 0.26s ease;

  &:hover {
    transform: translateY(-4px);
    border-color: rgba($champagne, 0.48);
    box-shadow: 0 22px 48px rgba(0, 0, 0, 0.52);
  }
}

.cocktail-visual {
  position: relative;
  height: 220px;
  background: radial-gradient(circle at 50% 38%, color-mix(in srgb, var(--drink-accent) 22%, #191529), #0b0a14);
  border-bottom: 1px solid rgba($champagne, 0.12);
  overflow: hidden;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.45s ease;
  }

  .cocktail-card:hover & img {
    transform: scale(1.04);
  }

  .abv-badge {
    position: absolute;
    top: 13px;
    left: 13px;
    padding: 4px 11px;
    border-radius: 999px;
    background: rgba(9, 8, 15, 0.78);
    backdrop-filter: blur(10px);
    border: 1px solid rgba($champagne, 0.26);
    font-size: 11px;
    font-variant-numeric: tabular-nums;
    color: $champagne;
  }
}

.cocktail-art-fallback {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;

  .art-halo {
    position: absolute;
    width: 140px;
    height: 140px;
    border-radius: 50%;
    background: radial-gradient(circle, var(--drink-accent), transparent 70%);
    opacity: 0.2;
    filter: blur(20px);
  }

  .art-glass-svg {
    width: 102px;
    height: 102px;
    position: relative;
    z-index: 1;
  }

  .art-caption {
    font-family: $display-en;
    font-style: italic;
    font-size: 13px;
    letter-spacing: 1.6px;
    color: rgba($champagne, 0.55);
  }
}

.cocktail-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 22px;
}

.cocktail-title-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;

  h3 {
    margin: 0;
    font-family: $serif;
    font-size: 20px;
    color: $ivory;
  }

  .creator-tag {
    font-size: 12px;
    color: rgba($muted, 0.78);
    white-space: nowrap;
  }
}

.cocktail-desc {
  margin: 0 0 16px;
  font-size: 13.5px;
  line-height: 1.75;
  color: rgba($muted, 0.88);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.ingredient-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 18px;

  span {
    font-size: 11.5px;
    padding: 3px 10px;
    border-radius: 999px;
    background: rgba($champagne, 0.06);
    border: 1px solid rgba($champagne, 0.14);
    color: rgba($ivory, 0.82);
  }
}

.cocktail-footer {
  margin-top: auto;
  padding-top: 14px;
  border-top: 1px solid rgba($champagne, 0.11);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

// === Cellar Spirits Atlas ===
.spirits-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}

.spirit-card {
  padding: 22px 24px;
  border-radius: 18px;
  background: linear-gradient(160deg, rgba(20, 17, 32, 0.85), rgba(13, 12, 22, 0.94));
  border: 1px solid rgba($champagne, 0.15);
  cursor: pointer;
  transition: all 0.24s ease;

  &:hover {
    transform: translateY(-3px);
    border-color: rgba($champagne, 0.48);
    box-shadow: 0 16px 36px rgba(0, 0, 0, 0.42);
  }
}

.spirit-meta-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;

  .spirit-no {
    font-family: $display-en;
    font-style: italic;
    font-size: 13px;
    letter-spacing: 1.4px;
    color: rgba($muted, 0.72);
  }

  .spirit-abv {
    font-size: 12px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: $champagne;
  }
}

.spirit-head {
  display: flex;
  align-items: center;
  gap: 13px;
  margin-bottom: 14px;

  .spirit-swatch {
    width: 38px;
    height: 38px;
    border-radius: 11px;
    background: radial-gradient(circle at 30% 30%, var(--spirit-color), rgba(255, 255, 255, 0.1));
    border: 1px solid rgba($champagne, 0.35);
    box-shadow: 0 0 18px color-mix(in srgb, var(--spirit-color) 36%, transparent);
    flex-shrink: 0;
  }

  h3 {
    margin: 0;
    font-family: $serif;
    font-size: 17px;
    color: $ivory;
  }

  .spirit-en {
    font-family: $display-en;
    font-style: italic;
    font-size: 14px;
    color: rgba($champagne, 0.8);
  }
}

.spirit-desc {
  margin: 0 0 16px;
  font-size: 13px;
  line-height: 1.7;
  color: rgba($muted, 0.85);
}

.abv-meter {
  height: 3px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  overflow: hidden;
  margin-bottom: 14px;

  .abv-bar {
    height: 100%;
    border-radius: 999px;
    background: linear-gradient(90deg, $champagne, $rose);
  }
}

.spirit-foot {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: rgba($muted, 0.82);

  .spirit-link {
    color: $champagne;
    font-weight: 500;
  }
}

// === Skeleton & Empty ===
.skeleton-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}

.skeleton-card {
  height: 230px;
  border-radius: 20px;
  background: linear-gradient(90deg, rgba(230, 184, 125, 0.04) 25%, rgba(230, 184, 125, 0.09) 50%, rgba(230, 184, 125, 0.04) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.4s infinite;

  &.tall {
    height: 370px;
  }
}

@keyframes shimmer {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}

.empty-state {
  text-align: center;
  padding: 58px 24px;
  border-radius: 20px;
  background: rgba(18, 16, 28, 0.55);
  border: 1px dashed rgba($champagne, 0.24);

  p {
    margin: 0 0 16px;
    color: rgba($muted, 0.85);
  }

  .reset-btn {
    padding: 8px 20px;
    border-radius: 999px;
    border: 1px solid rgba($champagne, 0.48);
    background: rgba($champagne, 0.12);
    color: $ivory;
    cursor: pointer;
  }
}

// === Footer ===
.portal-footer {
  position: relative;
  z-index: 1;
  margin-top: 44px;
  border-top: 1px solid rgba($champagne, 0.14);
  background: rgba(8, 7, 14, 0.92);
}

.footer-inner {
  max-width: 1240px;
  margin: 0 auto;
  padding: 46px 28px 30px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 24px;
}

.footer-brand {
  max-width: 440px;

  .brand-row {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 10px;

    img {
      width: 24px;
      height: 24px;
    }

    strong {
      font-family: $serif;
      font-size: 16px;
      color: $ivory;
    }
  }

  p {
    margin: 0;
    font-size: 13.5px;
    line-height: 1.75;
    color: rgba($muted, 0.82);
  }
}

.footer-links {
  display: flex;
  flex-wrap: wrap;
  gap: 26px;

  a {
    font-size: 13.5px;
    color: rgba($ivory, 0.72);
    transition: color 0.2s ease;

    &:hover {
      color: $champagne;
    }
  }
}

.footer-bottom {
  max-width: 1240px;
  margin: 0 auto;
  padding: 18px 28px 32px;
  border-top: 1px solid rgba($champagne, 0.08);
  font-size: 12px;
  color: rgba($muted, 0.6);
  text-align: center;
}

// === Bespoke Modals ===
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 200;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(5, 4, 10, 0.78);
  backdrop-filter: blur(12px);
}

.modal-panel {
  position: relative;
  width: 100%;
  max-width: 550px;
  max-height: 90vh;
  overflow-y: auto;
  padding: 28px;
  border-radius: 22px;
  background: #141120;
  border: 1px solid rgba($champagne, 0.26);
  box-shadow: 0 28px 80px rgba(0, 0, 0, 0.75);

  &.wide {
    max-width: 590px;
  }
}

.modal-close {
  position: absolute;
  top: 14px;
  right: 14px;
  width: 34px;
  height: 34px;
  border-radius: 999px;
  border: 1px solid rgba($champagne, 0.22);
  background: rgba(255, 255, 255, 0.04);
  color: rgba($ivory, 0.84);
  font-size: 20px;
  line-height: 1;
  cursor: pointer;

  &:hover {
    background: rgba($champagne, 0.14);
    color: #fff;
  }
}

.letter-sheet {
  padding: 10px;
  border-radius: 18px;
  background: linear-gradient(
    145deg,
    color-mix(in srgb, var(--sheet-color) 24%, #1b162b),
    #13101f
  );
  border: 1px solid rgba($champagne, 0.22);
  margin: 8px 0 18px;
}

.sheet-inner-border {
  padding: 24px 26px;
  border-radius: 12px;
  border: 1px solid rgba($champagne, 0.16);

  .sheet-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 18px;

    .sheet-to {
      font-size: 12.5px;
      letter-spacing: 1.5px;
      font-weight: 600;
      color: $champagne;
    }

    .sheet-style {
      font-size: 11px;
      padding: 2px 10px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.08);
      color: $ivory;
    }
  }

  .sheet-content {
    font-family: $serif;
    font-size: 20px;
    line-height: 2;
    color: $ivory;
    margin: 0 0 22px;
    white-space: pre-wrap;
  }

  .sheet-sign {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 13.5px;
    color: rgba($ivory, 0.78);

    small {
      color: rgba($muted, 0.78);
    }
  }
}

.cocktail-modal-hero {
  display: flex;
  gap: 20px;
  align-items: center;
  margin-bottom: 18px;
  padding-right: 28px;

  img,
  .cocktail-modal-art {
    width: 112px;
    height: 112px;
    border-radius: 16px;
    flex-shrink: 0;
    object-fit: cover;
    background: radial-gradient(circle, color-mix(in srgb, var(--drink-accent) 26%, #191529), #0b0a14);
    border: 1px solid rgba($champagne, 0.24);
    display: flex;
    align-items: center;
    justify-content: center;

    .art-glass-svg {
      width: 78px;
      height: 78px;
    }
  }

  .modal-base-pill {
    display: inline-block;
    font-size: 11.5px;
    padding: 3px 10px;
    border-radius: 999px;
    background: rgba($champagne, 0.14);
    color: $champagne;
    margin-bottom: 8px;
  }

  h2 {
    margin: 0 0 6px;
    font-family: $serif;
    font-size: 24px;
    color: $ivory;
  }

  .modal-creator {
    margin: 0;
    font-size: 13px;
    color: rgba($muted, 0.85);
  }
}

.modal-desc {
  margin: 0 0 18px;
  font-size: 14.5px;
  line-height: 1.85;
  color: rgba($ivory, 0.84);
}

.recipe-box {
  padding: 18px 20px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba($champagne, 0.16);
  margin-bottom: 20px;

  .recipe-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    margin-bottom: 14px;

    h4 {
      margin: 0;
      font-family: $serif;
      font-size: 15px;
      color: $champagne;
    }

    span {
      font-size: 10px;
      letter-spacing: 1.8px;
      color: rgba($muted, 0.7);
    }
  }

  .recipe-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;

    li {
      display: flex;
      align-items: baseline;
      gap: 10px;
      font-size: 13.5px;

      .ing-name {
        color: $ivory;
        white-space: nowrap;
      }

      .ing-dots {
        flex: 1;
        border-bottom: 1px dotted rgba($champagne, 0.25);
        transform: translateY(-3px);
      }

      .ing-amount {
        font-variant-numeric: tabular-nums;
        color: $champagne;
        white-space: nowrap;
      }
    }
  }

  .recipe-empty {
    margin: 0;
    font-size: 13px;
    color: rgba($muted, 0.8);
  }
}

.modal-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;

  .modal-views {
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    color: rgba($muted, 0.82);
  }

  .modal-btns {
    display: flex;
    gap: 10px;
  }

  .modal-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 16px;
    border-radius: 999px;
    border: 1px solid rgba($champagne, 0.24);
    background: rgba(255, 255, 255, 0.04);
    color: $ivory;
    font-size: 13px;
    cursor: pointer;
    transition: all 0.2s ease;

    &:hover {
      background: rgba($champagne, 0.14);
    }

    &.heart.liked,
    &.heart:hover {
      background: rgba($rose, 0.2);
      border-color: rgba($rose, 0.7);
      color: $rose-soft;
    }
  }
}

.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.2s ease;
}

.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}

.slide-down-enter-active,
.slide-down-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.slide-down-enter-from,
.slide-down-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

.nav-matcher {
  padding: 8px 15px;
  border-radius: 999px;
  border: 1px solid rgba($champagne, 0.36);
  background: rgba($champagne, 0.1);
  color: $champagne;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.22s ease;

  &:hover {
    background: rgba($champagne, 0.2);
    border-color: rgba($champagne, 0.72);
    color: $ivory;
    transform: translateY(-1px);
  }
}

.mobile-matcher-btn {
  margin-top: 8px;
  padding: 10px 14px;
  border-radius: 12px;
  border: 1px solid rgba($champagne, 0.42);
  background: rgba($champagne, 0.12);
  color: $champagne;
  font-size: 13.5px;
  font-weight: 500;
  text-align: center;
  cursor: pointer;
}

.section-matcher-btn {
  height: 44px;
  padding: 0 18px;
  border-radius: 999px;
  border: 1px solid rgba($champagne, 0.46);
  background: rgba($champagne, 0.12);
  color: $champagne;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.22s ease;

  &:hover {
    border-color: rgba($champagne, 0.8);
    background: rgba($champagne, 0.22);
    color: $ivory;
  }
}

.paired-pill {
  position: absolute;
  top: 12px;
  right: 12px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(16, 13, 28, 0.8);
  border: 1px solid rgba($rose, 0.5);
  color: $rose-soft;
  font-size: 11px;
  backdrop-filter: blur(8px);
}

.paired-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 14px 18px;
  margin: 14px 0 6px;
  border-radius: 16px;
  border: 1px solid rgba($champagne, 0.26);
  background: linear-gradient(135deg, rgba($rose, 0.12), rgba($champagne, 0.08));
  cursor: pointer;
  transition: all 0.22s ease;

  &:hover {
    border-color: rgba($champagne, 0.58);
    transform: translateY(-1px);
  }

  .paired-eyebrow {
    display: block;
    font-size: 10.5px;
    letter-spacing: 1.2px;
    color: $champagne;
    margin-bottom: 4px;
  }

  strong {
    font-family: $serif;
    font-size: 15.5px;
    color: $ivory;
  }

  small {
    color: $muted;
    font-size: 12.5px;
  }

  .paired-letter-copy {
    min-width: 0;

    p {
      margin: 0;
      font-family: $serif;
      font-size: 13.5px;
      line-height: 1.65;
      color: rgba($ivory, 0.9);
    }
  }

  .paired-arrow {
    flex-shrink: 0;
    font-size: 12.5px;
    color: $rose-soft;
    font-weight: 500;
  }
}

.modal-btn.poster {
  border-color: rgba($champagne, 0.55);
  background: rgba($champagne, 0.14);
  color: $champagne;

  &:hover:not(:disabled) {
    background: rgba($champagne, 0.26);
    color: $ivory;
  }

  &:disabled {
    opacity: 0.55;
    cursor: wait;
  }
}

.nav-compose {
  padding: 8px 16px;
  border-radius: 999px;
  border: 1px solid rgba($rose, 0.55);
  background: linear-gradient(135deg, rgba($rose, 0.24), rgba($champagne, 0.14));
  color: $ivory;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.22s ease;

  &:hover {
    background: linear-gradient(135deg, rgba($rose, 0.36), rgba($champagne, 0.22));
    border-color: rgba($rose, 0.85);
    transform: translateY(-1px);
  }
}

.mobile-compose-btn {
  margin-top: 6px;
  padding: 10px 14px;
  border-radius: 12px;
  border: 1px solid rgba($rose, 0.45);
  background: rgba($rose, 0.16);
  color: $ivory;
  font-size: 13.5px;
  font-weight: 500;
  text-align: center;
  cursor: pointer;
}

.load-error-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 14px 20px;
  margin-bottom: 24px;
  border-radius: 16px;
  background: rgba($rose, 0.12);
  border: 1px solid rgba($rose, 0.42);
  color: #ffd5e3;
  font-size: 13.5px;

  .retry-btn {
    padding: 7px 16px;
    border-radius: 999px;
    border: 1px solid rgba($champagne, 0.5);
    background: rgba($champagne, 0.16);
    color: $ivory;
    font-size: 12.5px;
    cursor: pointer;

    &:hover {
      background: rgba($champagne, 0.28);
    }
  }
}

.btn-hero.compose {
  border: 1px solid rgba($champagne, 0.5);
  background: rgba($champagne, 0.12);
  color: $ivory;

  &:hover {
    background: rgba($champagne, 0.22);
    border-color: rgba($champagne, 0.78);
    transform: translateY(-1px);
  }
}

.section-tools {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.section-compose-btn {
  height: 44px;
  padding: 0 18px;
  border-radius: 999px;
  border: 1px solid rgba($rose, 0.52);
  background: linear-gradient(135deg, rgba($rose, 0.22), rgba($champagne, 0.14));
  color: $ivory;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.22s ease;

  &:hover {
    border-color: rgba($rose, 0.85);
    background: linear-gradient(135deg, rgba($rose, 0.34), rgba($champagne, 0.22));
  }
}

// === Responsive ===
@media (max-width: 1024px) {
  .hero-grid {
    grid-template-columns: 1fr;
    gap: 36px;
  }

  .cards-grid,
  .cocktails-grid,
  .spirits-grid,
  .skeleton-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .nav-inner {
    padding: 0 18px;
  }

  .nav-links,
  .nav-matcher,
  .nav-compose,
  .nav-explore {
    display: none;
  }

  .section-tools {
    width: 100%;
  }

  .mobile-menu-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .portal-main {
    padding: 96px 18px 40px;
  }

  .hero-section {
    padding: 12px 0 46px;
  }

  .hero-metrics {
    width: 100%;
    justify-content: space-between;
    gap: 12px;
    padding: 14px 18px;

    .metric-divider {
      display: none;
    }
  }

  .cards-grid,
  .cocktails-grid,
  .spirits-grid,
  .skeleton-grid {
    grid-template-columns: 1fr;
  }

  .section-search {
    width: 100%;
  }

  .cocktail-modal-hero {
    flex-direction: column;
    text-align: center;
    padding-right: 0;
  }
}
</style>
