<template>
  <div class="portal-page">
    <!-- Toast Notification -->
    <transition name="toast-pop">
      <div v-if="toast.visible" class="portal-toast" :class="toast.type" role="status">
        {{ toast.text }}
      </div>
    </transition>

    <!-- Ambient Atmospheric Backdrop -->
    <div class="portal-backdrop" aria-hidden="true">
      <div class="nebula nebula-rose"></div>
      <div class="nebula nebula-violet"></div>
      <div class="nebula nebula-amber"></div>
      <div class="star-grid"></div>
    </div>

    <!-- Sticky Glass Navigation (Pure Public Visitor Navigation — Zero Login Chrome) -->
    <header class="portal-nav" :class="{ scrolled: isScrolled }">
      <div class="nav-inner">
        <a href="#top" class="brand" @click.prevent="scrollTo('top')">
          <span class="brand-mark">
            <img src="@/assets/logo.svg" alt="LoveLounge Logo" />
          </span>
          <span class="brand-text">
            <strong>{{ siteInfo.name }}</strong>
            <small>恋与酒歌</small>
          </span>
        </a>

        <nav class="nav-links" aria-label="主导航">
          <a href="#galaxy" @click.prevent="scrollTo('galaxy')">星河漫游</a>
          <a href="#cards" @click.prevent="scrollTo('cards')">恋爱卡片墙</a>
          <a href="#cocktails" @click.prevent="scrollTo('cocktails')">微醺酒单</a>
          <a href="#spirits" @click.prevent="scrollTo('spirits')">基酒图鉴</a>
        </nav>

        <div class="nav-actions">
          <button type="button" class="nav-explore" @click="scrollTo('galaxy')">
            <span>探索 3D 星河</span>
            <svg viewBox="0 0 24 24" class="ico" aria-hidden="true">
              <path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>

          <button
            type="button"
            class="mobile-menu-btn"
            aria-label="切换导航菜单"
            @click="mobileMenuOpen = !mobileMenuOpen"
          >
            <svg viewBox="0 0 24 24" class="ico-lg" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" />
            </svg>
          </button>
        </div>
      </div>

      <!-- Mobile Dropdown Nav -->
      <transition name="slide-down">
        <div v-if="mobileMenuOpen" class="mobile-nav">
          <a href="#galaxy" @click.prevent="scrollTo('galaxy')">星河漫游</a>
          <a href="#cards" @click.prevent="scrollTo('cards')">恋爱卡片墙</a>
          <a href="#cocktails" @click.prevent="scrollTo('cocktails')">微醺酒单</a>
          <a href="#spirits" @click.prevent="scrollTo('spirits')">基酒图鉴</a>
        </div>
      </transition>
    </header>

    <main id="top" class="portal-main">
      <!-- Hero Section -->
      <section class="hero-section">
        <div class="hero-grid">
          <div class="hero-copy">
            <div class="hero-eyebrow">
              <span class="pulse-dot"></span>
              <span>公开漫游 · 无需登录与注册</span>
            </div>

            <h1 class="hero-title">
              在星河与微醺之间，<br />
              <span class="gradient-accent">收藏每一封心动</span>
            </h1>

            <p class="hero-desc">
              {{ siteInfo.description }}
              打开网址即可漫游 3D 爱情宇宙、阅读来自旅人的温柔寄语，品味深夜酒馆的专属特调鸡尾酒配方。
            </p>

            <div class="hero-buttons">
              <button type="button" class="btn-hero primary" @click="scrollTo('galaxy')">
                <span>漫游 3D 爱情星河</span>
                <svg viewBox="0 0 24 24" class="ico" aria-hidden="true">
                  <path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </button>
              <button type="button" class="btn-hero ghost" @click="scrollTo('cards')">
                <span>浏览恋爱卡片墙</span>
              </button>
            </div>

            <!-- Live Metrics Strip -->
            <div class="hero-metrics">
              <div class="metric-item">
                <strong>{{ stats.loveCardCount }}</strong>
                <span>公开恋爱卡片</span>
              </div>
              <div class="metric-divider"></div>
              <div class="metric-item">
                <strong>{{ stats.cocktailCount }}</strong>
                <span>酒馆特调配方</span>
              </div>
              <div class="metric-divider"></div>
              <div class="metric-item">
                <strong>{{ stats.totalLikes.toLocaleString() }}</strong>
                <span>累计心动点赞</span>
              </div>
              <div class="metric-divider"></div>
              <div class="metric-item">
                <strong>{{ stats.baseCount }}</strong>
                <span>馆藏经典基酒</span>
              </div>
            </div>
          </div>

          <!-- Featured Tonight's Preview -->
          <div class="hero-showcase">
            <article
              v-if="featuredCard"
              class="showcase-card letter-preview"
              :style="{ '--card-tint': featuredCard.backgroundColor || '#FF6B9D' }"
              @click="openCardDetail(featuredCard)"
            >
              <div class="showcase-label">
                <span>今晚精选信笺</span>
                <span class="mini-stat">
                  <svg viewBox="0 0 24 24" class="ico-sm" aria-hidden="true">
                    <path d="M12 20.5 4.8 13.7a4.9 4.9 0 0 1 6.9-6.9L12 7.1l.3-.3a4.9 4.9 0 0 1 6.9 6.9L12 20.5Z" fill="currentColor" />
                  </svg>
                  {{ featuredCard.likeCount }}
                </span>
              </div>
              <p class="preview-recipient">To {{ featuredCard.recipientName || '远方的你' }}</p>
              <p class="preview-quote">“{{ featuredCard.content }}”</p>
              <div class="preview-footer">
                <span>—— {{ featuredCard.senderName }}</span>
                <span class="read-link">展开阅读 →</span>
              </div>
            </article>

            <article
              v-if="featuredCocktail"
              class="showcase-card drink-preview"
              :style="{ '--drink-tint': featuredCocktail.baseColor || '#C084FC' }"
              @click="openCocktailDetail(featuredCocktail)"
            >
              <div class="showcase-label">
                <span>酒馆今日推荐</span>
                <span class="mini-stat">{{ featuredCocktail.baseName }} · {{ featuredCocktail.alcoholContent }}%</span>
              </div>
              <div class="drink-preview-body">
                <div class="drink-mini-art">
                  <img
                    v-if="featuredCocktail.imageUrl"
                    :src="resolveAssetUrl(featuredCocktail.imageUrl)"
                    :alt="featuredCocktail.name"
                  />
                  <svg v-else viewBox="0 0 64 64" class="mini-glass-svg" aria-hidden="true">
                    <path d="M14 14 L50 14 L34 34 L34 50 L44 50 L44 54 L20 54 L20 50 L30 50 L30 34 Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" />
                    <path d="M21 21 L43 21 L32 33 Z" fill="currentColor" opacity="0.42" />
                    <circle cx="38" cy="18" r="3" fill="#FF6B9D" />
                  </svg>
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

      <!-- Section 1: 3D Love Galaxy -->
      <section id="galaxy" class="portal-section">
        <div class="section-head">
          <div class="section-eyebrow">01 · INTERACTIVE 3D UNIVERSE</div>
          <h2>3D 爱情星河</h2>
          <p>每一封恋爱卡片与每一杯酒馆特调，都是一颗在夜空中缓缓旋转的星辰。点击任意星体即可查看完整故事。</p>
        </div>

        <PublicGalaxyCanvas
          :love-cards="loveCards"
          :cocktails="cocktails"
          :loading="loading"
          @select-card="openCardDetail"
          @select-cocktail="openCocktailDetail"
        />
      </section>

      <!-- Section 2: Love Cards Wall -->
      <section id="cards" class="portal-section">
        <div class="section-head split">
          <div>
            <div class="section-eyebrow">02 · LOVE LETTERS</div>
            <h2>恋爱卡片墙</h2>
            <p>公开展示来自星河的温柔寄语，支持按风格筛选、关键词搜索与匿名心动点赞。</p>
          </div>

          <div class="section-search">
            <svg viewBox="0 0 24 24" class="search-icon" aria-hidden="true">
              <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="1.9" />
              <path d="m20 20-3.8-3.8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" />
            </svg>
            <input
              v-model.trim="cardKeyword"
              type="text"
              placeholder="搜索情话、收件人或署名..."
              aria-label="搜索恋爱卡片"
            />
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
            :style="{ '--card-accent': card.backgroundColor || '#FF6B9D' }"
            @click="openCardDetail(card)"
          >
            <div class="card-glow-bar"></div>
            <div class="card-top">
              <span class="card-to">To {{ card.recipientName || '远方的你' }}</span>
              <span class="card-style-tag">{{ getCardStyleLabel(card.cardStyle) }}</span>
            </div>

            <p class="card-body">“{{ card.content }}”</p>

            <div class="card-footer">
              <span class="card-sender">—— {{ card.senderName }}</span>
              <div class="card-actions">
                <span class="stat-pill">
                  <svg viewBox="0 0 24 24" class="ico-sm" aria-hidden="true">
                    <path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12Z" fill="none" stroke="currentColor" stroke-width="1.8" />
                    <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.8" />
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
                      stroke-width="1.8"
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

      <!-- Section 3: Cocktail Lounge Menu -->
      <section id="cocktails" class="portal-section">
        <div class="section-head split">
          <div>
            <div class="section-eyebrow">03 · MIDNIGHT MIXOLOGY</div>
            <h2>微醺酒馆 · 特调酒单</h2>
            <p>探索每一杯原创鸡尾酒的基酒搭配、精准配料比例与风味故事。</p>
          </div>

          <div class="section-search">
            <svg viewBox="0 0 24 24" class="search-icon" aria-hidden="true">
              <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="1.9" />
              <path d="m20 20-3.8-3.8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" />
            </svg>
            <input
              v-model.trim="cocktailKeyword"
              type="text"
              placeholder="搜索酒名、风味描述或配料..."
              aria-label="搜索特调鸡尾酒"
            />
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
            :style="{ '--drink-accent': drink.baseColor || '#C084FC' }"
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
                <svg viewBox="0 0 120 120" class="art-glass-svg" aria-hidden="true">
                  <defs>
                    <linearGradient :id="`liq-${drink.id}`" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" :stop-color="drink.baseColor || '#C084FC'" stop-opacity="0.88" />
                      <stop offset="100%" stop-color="#FF6B9D" stop-opacity="0.72" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M26 26 L94 26 L63 64 L63 94 L82 94 L82 99 L38 99 L38 94 L57 94 L57 64 Z"
                    fill="none"
                    stroke="rgba(255,255,255,0.68)"
                    stroke-width="2.4"
                    stroke-linejoin="round"
                  />
                  <path d="M36 36 L84 36 L60 61 Z" :fill="`url(#liq-${drink.id})`" />
                  <line x1="70" y1="14" x2="54" y2="54" stroke="#F5B971" stroke-width="2" stroke-linecap="round" />
                  <circle cx="72" cy="30" r="5" fill="#FF6B9D" />
                  <circle cx="54" cy="45" r="2" fill="rgba(255,255,255,0.75)" />
                  <circle cx="64" cy="49" r="1.6" fill="rgba(255,255,255,0.65)" />
                </svg>
                <span class="art-caption">{{ drink.baseNameEn }} Signature</span>
              </div>

              <span class="abv-badge">{{ drink.baseName }} · {{ drink.alcoholContent }}% ABV</span>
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
                    <path d="M2 12s3.8-6.5 10-6.5S22 12 22 12s-3.8 6.5-10 6.5S2 12 2 12Z" fill="none" stroke="currentColor" stroke-width="1.8" />
                    <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.8" />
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
                      stroke-width="1.8"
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

      <!-- Section 4: Base Spirits Atlas -->
      <section id="spirits" class="portal-section">
        <div class="section-head">
          <div class="section-eyebrow">04 · SPIRITS ATLAS</div>
          <h2>基酒风味图鉴</h2>
          <p>六大经典烈酒基酒构成微醺酒馆的灵魂风味。点击任意基酒即可筛选对应的特调酒单。</p>
        </div>

        <div class="spirits-grid">
          <article
            v-for="base in bases"
            :key="base.id"
            class="spirit-card"
            :style="{ '--spirit-color': base.color }"
            @click="selectSpiritAndScroll(base.id)"
          >
            <div class="spirit-head">
              <div class="spirit-swatch"></div>
              <div>
                <h3>{{ base.name }}</h3>
                <span class="spirit-en">{{ base.nameEn }}</span>
              </div>
              <span class="spirit-abv">{{ base.alcoholContent }}°</span>
            </div>

            <p class="spirit-desc">{{ base.description }}</p>

            <div class="abv-meter">
              <div class="abv-bar" :style="{ width: `${Math.min(100, (base.alcoholContent / 60) * 100)}%` }"></div>
            </div>

            <div class="spirit-foot">
              <span>{{ countCocktailsByBase(base.id) }} 款相关特调</span>
              <span class="spirit-link">筛选酒单 →</span>
            </div>
          </article>
        </div>
      </section>
    </main>

    <!-- Footer -->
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
          <a href="#galaxy" @click.prevent="scrollTo('galaxy')">3D 爱情星河</a>
          <a href="#cards" @click.prevent="scrollTo('cards')">恋爱卡片墙</a>
          <a href="#cocktails" @click.prevent="scrollTo('cocktails')">微醺酒单</a>
          <a href="#spirits" @click.prevent="scrollTo('spirits')">基酒图鉴</a>
        </div>
      </div>

      <div class="footer-bottom">
        <span>© 2026 LoveLounge · Powered by Cloudflare Pages, Workers, D1, KV &amp; R2</span>
      </div>
    </footer>

    <!-- Bespoke Glass Modal: Love Card Detail -->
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
            :style="{ '--sheet-color': activeCard.backgroundColor || '#FF6B9D' }"
          >
            <div class="sheet-top">
              <span class="sheet-to">To {{ activeCard.recipientName || '远方的你' }}</span>
              <span class="sheet-style">{{ getCardStyleLabel(activeCard.cardStyle) }}</span>
            </div>
            <p class="sheet-content">“{{ activeCard.content }}”</p>
            <div class="sheet-sign">
              <span>—— {{ activeCard.senderName }}</span>
              <small v-if="activeCard.createTime">{{ formatDate(activeCard.createTime) }}</small>
            </div>
          </div>

          <div class="modal-actions">
            <span class="modal-views">{{ activeCard.viewCount }} 次浏览</span>
            <div class="modal-btns">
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
                    stroke-width="1.8"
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

    <!-- Bespoke Glass Modal: Cocktail Detail -->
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

          <div class="cocktail-modal-hero" :style="{ '--drink-accent': activeCocktail.baseColor || '#C084FC' }">
            <img
              v-if="activeCocktail.imageUrl"
              :src="resolveAssetUrl(activeCocktail.imageUrl)"
              :alt="activeCocktail.name"
            />
            <div v-else class="cocktail-modal-art">
              <svg viewBox="0 0 120 120" class="art-glass-svg" aria-hidden="true">
                <path
                  d="M26 26 L94 26 L63 64 L63 94 L82 94 L82 99 L38 99 L38 94 L57 94 L57 64 Z"
                  fill="none"
                  stroke="rgba(255,255,255,0.72)"
                  stroke-width="2.4"
                  stroke-linejoin="round"
                />
                <path d="M36 36 L84 36 L60 61 Z" :fill="activeCocktail.baseColor || '#C084FC'" opacity="0.72" />
                <circle cx="72" cy="30" r="5" fill="#FF6B9D" />
              </svg>
            </div>
            <div class="cocktail-modal-head">
              <span class="modal-base-pill">
                {{ activeCocktail.baseName }} ({{ activeCocktail.baseNameEn }}) · {{ activeCocktail.alcoholContent }}% ABV
              </span>
              <h2>{{ activeCocktail.name }}</h2>
              <p class="modal-creator">调酒师：{{ activeCocktail.creatorName }}</p>
            </div>
          </div>

          <p class="modal-desc">{{ activeCocktail.description || '一杯在深夜星河下缓缓绽放的微醺特调。' }}</p>

          <div class="recipe-box">
            <h4>特调配方清单</h4>
            <ul v-if="activeCocktail.ingredients.length" class="recipe-list">
              <li>
                <span class="ing-name">基酒 · {{ activeCocktail.baseName }}</span>
                <span class="ing-amount">{{ activeCocktail.alcoholContent }}% ABV</span>
              </li>
              <li v-for="ing in activeCocktail.ingredients" :key="ing.id">
                <span class="ing-name">{{ ing.name }}</span>
                <span class="ing-amount">{{ ing.amount }} {{ ing.unit }}</span>
              </li>
            </ul>
            <p v-else class="recipe-empty">纯饮基酒风味，建议加冰慢品。</p>
          </div>

          <div class="modal-actions">
            <span class="modal-views">{{ activeCocktail.viewCount }} 次品鉴</span>
            <div class="modal-btns">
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
                    stroke-width="1.8"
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
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import PublicGalaxyCanvas from '@/components/PublicGalaxyCanvas.vue'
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
  type PublicLoveCard
} from '@/api/portal'

const loading = ref(true)
const isScrolled = ref(false)
const mobileMenuOpen = ref(false)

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
  description: '恋与酒歌 - 运行于 Cloudflare 边缘网络的浪漫星河与微醺酒馆。'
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
  return cocktails.value.filter((drink) => {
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
  card.viewCount += 1
  stats.value.totalViews += 1
  recordPublicLoveCardView(card.id)
}

function openCocktailDetail(drink: PublicCocktailCreation) {
  activeCard.value = null
  activeCocktail.value = drink
  drink.viewCount += 1
  stats.value.totalViews += 1
  recordPublicCocktailView(drink.id)
}

function closeModals() {
  activeCard.value = null
  activeCocktail.value = null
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
    showToast('已送出一颗心动 ❤️')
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
    showToast('已为这杯特调点赞 🍸')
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
  try {
    const data = await getPortalOverview()
    siteInfo.value = data.site
    stats.value = data.stats
    loveCards.value = data.loveCards || []
    cocktails.value = data.cocktails || []
    bases.value = data.bases || []
  } catch (err) {
    showToast(err instanceof Error ? err.message : '加载门户数据失败', 'warn')
  } finally {
    loading.value = false
  }
}

function handleScroll() {
  isScrolled.value = window.scrollY > 24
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
$serif-font: 'Noto Serif SC', 'Songti SC', Georgia, serif;
$rose: #ff6b9d;
$violet: #c084fc;
$amber: #f5b971;
$midnight: #060612;

.portal-page {
  position: relative;
  min-height: 100vh;
  background: $midnight;
  color: #f8fafc;
  overflow-x: hidden;
}

.ico {
  width: 16px;
  height: 16px;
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
  padding: 10px 20px;
  border-radius: 999px;
  font-size: 13.5px;
  font-weight: 500;
  color: #fff;
  background: rgba(16, 16, 36, 0.94);
  backdrop-filter: blur(14px);
  border: 1px solid rgba($rose, 0.55);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.5);

  &.warn {
    border-color: rgba($amber, 0.65);
    color: #fde68a;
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

// === Ambient Backdrop ===
.portal-backdrop {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  overflow: hidden;

  .nebula {
    position: absolute;
    border-radius: 50%;
    filter: blur(120px);
    opacity: 0.24;
  }

  .nebula-rose {
    width: 680px;
    height: 680px;
    top: -220px;
    right: -120px;
    background: radial-gradient(circle, $rose 0%, transparent 70%);
  }

  .nebula-violet {
    width: 620px;
    height: 620px;
    top: 34%;
    left: -200px;
    background: radial-gradient(circle, $violet 0%, transparent 70%);
  }

  .nebula-amber {
    width: 520px;
    height: 520px;
    bottom: -180px;
    right: 12%;
    background: radial-gradient(circle, $amber 0%, transparent 70%);
    opacity: 0.16;
  }

  .star-grid {
    position: absolute;
    inset: 0;
    background-image: radial-gradient(rgba(255, 255, 255, 0.14) 1px, transparent 1px);
    background-size: 46px 46px;
    mask-image: radial-gradient(ellipse at 50% 20%, rgba(0, 0, 0, 0.7), transparent 78%);
  }
}

// === Sticky Top Nav ===
.portal-nav {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
  transition: background 0.28s ease, border-color 0.28s ease, backdrop-filter 0.28s ease;
  border-bottom: 1px solid transparent;

  &.scrolled {
    background: rgba(8, 8, 22, 0.82);
    backdrop-filter: blur(20px);
    -webkit-backdrop-filter: blur(20px);
    border-bottom-color: rgba(255, 255, 255, 0.08);
  }
}

.nav-inner {
  max-width: 1240px;
  margin: 0 auto;
  height: 74px;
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
  color: #fff;

  .brand-mark {
    width: 40px;
    height: 40px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(135deg, rgba($rose, 0.22), rgba($violet, 0.22));
    border: 1px solid rgba(255, 255, 255, 0.14);

    img {
      width: 26px;
      height: 26px;
    }
  }

  .brand-text {
    display: flex;
    flex-direction: column;
    line-height: 1.15;

    strong {
      font-size: 17px;
      font-weight: 700;
      letter-spacing: 0.4px;
    }

    small {
      font-size: 11px;
      color: rgba(245, 185, 113, 0.85);
      letter-spacing: 2px;
    }
  }
}

.nav-links {
  display: flex;
  align-items: center;
  gap: 32px;

  a {
    color: rgba(226, 232, 240, 0.76);
    font-size: 14px;
    font-weight: 500;
    transition: color 0.2s ease;

    &:hover {
      color: #fff;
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
  gap: 7px;
  padding: 9px 18px;
  border-radius: 999px;
  border: 1px solid rgba($rose, 0.45);
  background: linear-gradient(135deg, rgba($rose, 0.2), rgba($violet, 0.2));
  color: #fff;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.22s ease;

  &:hover {
    border-color: rgba($rose, 0.8);
    transform: translateY(-1px);
    box-shadow: 0 8px 24px rgba($rose, 0.25);
  }
}

.mobile-menu-btn {
  display: none;
  width: 40px;
  height: 40px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.05);
  color: #fff;
  cursor: pointer;
}

.mobile-nav {
  display: flex;
  flex-direction: column;
  padding: 12px 24px 20px;
  background: rgba(9, 9, 24, 0.96);
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  gap: 12px;

  a {
    color: rgba(226, 232, 240, 0.85);
    font-size: 15px;
    padding: 6px 0;
  }
}

// === Main Container ===
.portal-main {
  position: relative;
  z-index: 1;
  max-width: 1240px;
  margin: 0 auto;
  padding: 112px 28px 60px;
}

// === Hero ===
.hero-section {
  padding: 28px 0 88px;
}

.hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.12fr) minmax(0, 0.88fr);
  gap: 52px;
  align-items: center;
}

.hero-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  padding: 6px 14px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.12);
  font-size: 12px;
  color: rgba(245, 185, 113, 0.92);
  margin-bottom: 24px;

  .pulse-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: $rose;
    box-shadow: 0 0 12px $rose;
  }
}

.hero-title {
  font-family: $serif-font;
  font-size: clamp(36px, 4.8vw, 58px);
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: -0.01em;
  margin: 0 0 22px;
  color: #fff;

  .gradient-accent {
    background: linear-gradient(100deg, #ff85b3 0%, #f5b971 52%, #c084fc 100%);
    background-clip: text;
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
  }
}

.hero-desc {
  font-size: 16px;
  line-height: 1.85;
  color: rgba(203, 213, 225, 0.78);
  max-width: 560px;
  margin: 0 0 32px;
}

.hero-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 14px;
  margin-bottom: 44px;
}

.btn-hero {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 14px 28px;
  border-radius: 999px;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.25s ease;

  &.primary {
    border: none;
    color: #fff;
    background: linear-gradient(135deg, $rose 0%, #9b5de5 100%);
    box-shadow: 0 12px 34px rgba($rose, 0.34);

    &:hover {
      transform: translateY(-2px);
      box-shadow: 0 16px 40px rgba($rose, 0.5);
    }
  }

  &.ghost {
    border: 1px solid rgba(255, 255, 255, 0.2);
    background: rgba(255, 255, 255, 0.04);
    color: #f8fafc;

    &:hover {
      background: rgba(255, 255, 255, 0.1);
      border-color: rgba($amber, 0.55);
    }
  }
}

.hero-metrics {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 22px;
  padding: 18px 26px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.035);
  border: 1px solid rgba(255, 255, 255, 0.09);
  backdrop-filter: blur(16px);

  .metric-item {
    display: flex;
    flex-direction: column;
    gap: 2px;

    strong {
      font-size: 24px;
      font-weight: 700;
      color: #fff;
      line-height: 1.2;
    }

    span {
      font-size: 12px;
      color: rgba(148, 163, 184, 0.85);
    }
  }

  .metric-divider {
    width: 1px;
    height: 30px;
    background: rgba(255, 255, 255, 0.1);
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
  padding: 24px;
  border-radius: 22px;
  background: rgba(16, 16, 36, 0.72);
  border: 1px solid rgba(255, 255, 255, 0.12);
  backdrop-filter: blur(22px);
  cursor: pointer;
  transition: transform 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease;
  overflow: hidden;

  &:hover {
    transform: translateY(-4px);
    border-color: rgba($rose, 0.45);
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5);
  }

  &.letter-preview::before {
    content: '';
    position: absolute;
    inset: 0 0 auto 0;
    height: 3px;
    background: linear-gradient(90deg, var(--card-tint), $amber);
  }

  &.drink-preview::before {
    content: '';
    position: absolute;
    inset: 0 0 auto 0;
    height: 3px;
    background: linear-gradient(90deg, var(--drink-tint), $violet);
  }
}

.showcase-label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: rgba(245, 185, 113, 0.9);
  margin-bottom: 12px;

  .mini-stat {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: rgba(255, 158, 192, 0.92);
  }
}

.preview-recipient {
  font-size: 13px;
  color: rgba(203, 213, 225, 0.7);
  margin: 0 0 8px;
}

.preview-quote {
  font-family: $serif-font;
  font-size: 19px;
  line-height: 1.75;
  color: #fff;
  margin: 0 0 16px;
}

.preview-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
  color: rgba(148, 163, 184, 0.85);

  .read-link {
    color: $rose;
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
  background: radial-gradient(circle at 35% 30%, rgba($violet, 0.3), rgba(8, 8, 22, 0.9));
  border: 1px solid rgba(255, 255, 255, 0.12);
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
    width: 46px;
    height: 46px;
  }
}

.drink-preview-info {
  min-width: 0;

  h3 {
    margin: 0 0 6px;
    font-size: 18px;
    font-family: $serif-font;
    color: #fff;
  }

  p {
    margin: 0 0 10px;
    font-size: 13px;
    line-height: 1.55;
    color: rgba(203, 213, 225, 0.75);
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
    background: rgba(255, 255, 255, 0.06);
    color: rgba(226, 232, 240, 0.82);
  }
}

// === Sections Common ===
.portal-section {
  padding: 56px 0;
  scroll-margin-top: 86px;
}

.section-head {
  margin-bottom: 28px;

  &.split {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    flex-wrap: wrap;
    gap: 20px;
  }

  .section-eyebrow {
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 2.2px;
    color: $amber;
    margin-bottom: 8px;
  }

  h2 {
    font-family: $serif-font;
    font-size: clamp(26px, 3vw, 34px);
    font-weight: 700;
    margin: 0 0 10px;
    color: #fff;
  }

  p {
    margin: 0;
    font-size: 15px;
    color: rgba(203, 213, 225, 0.72);
    max-width: 620px;
  }
}

.section-search {
  position: relative;
  width: 300px;
  max-width: 100%;

  .search-icon {
    position: absolute;
    left: 14px;
    top: 50%;
    transform: translateY(-50%);
    width: 16px;
    height: 16px;
    color: rgba(148, 163, 184, 0.8);
  }

  input {
    width: 100%;
    height: 42px;
    padding: 0 16px 0 40px;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.14);
    background: rgba(255, 255, 255, 0.05);
    color: #fff;
    font-size: 14px;
    outline: none;
    transition: border-color 0.2s ease, background 0.2s ease;

    &::placeholder {
      color: rgba(148, 163, 184, 0.72);
    }

    &:focus {
      border-color: rgba($rose, 0.65);
      background: rgba(255, 255, 255, 0.08);
    }
  }
}

.filter-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 24px;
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
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.04);
  color: rgba(226, 232, 240, 0.76);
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
    color: #fff;
    border-color: rgba(255, 255, 255, 0.3);
  }

  &.active {
    background: rgba($rose, 0.2);
    border-color: rgba($rose, 0.7);
    color: #fff;
  }
}

.sort-group {
  display: inline-flex;
  padding: 3px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.1);
}

.sort-btn {
  padding: 5px 14px;
  border-radius: 999px;
  border: none;
  background: transparent;
  color: rgba(203, 213, 225, 0.7);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s ease;

  &.active {
    background: rgba(255, 255, 255, 0.12);
    color: #fff;
  }
}

// === Love Cards Grid ===
.cards-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}

.love-card-item {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 24px;
  min-height: 224px;
  border-radius: 20px;
  background: linear-gradient(
    160deg,
    color-mix(in srgb, var(--card-accent) 13%, rgba(16, 16, 36, 0.92)) 0%,
    rgba(13, 13, 28, 0.92) 100%
  );
  border: 1px solid rgba(255, 255, 255, 0.1);
  cursor: pointer;
  transition: transform 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease;
  overflow: hidden;

  .card-glow-bar {
    position: absolute;
    inset: 0 0 auto 0;
    height: 3px;
    background: linear-gradient(90deg, var(--card-accent), transparent 85%);
  }

  &:hover {
    transform: translateY(-4px);
    border-color: color-mix(in srgb, var(--card-accent) 60%, transparent);
    box-shadow: 0 18px 42px rgba(0, 0, 0, 0.45);
  }
}

.card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;

  .card-to {
    font-size: 13px;
    font-weight: 600;
    color: rgba(248, 250, 252, 0.9);
  }

  .card-style-tag {
    font-size: 11px;
    padding: 2px 9px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.08);
    color: rgba(226, 232, 240, 0.78);
  }
}

.card-body {
  font-family: $serif-font;
  font-size: 16px;
  line-height: 1.85;
  color: rgba(248, 250, 252, 0.95);
  margin: 0 0 22px;
  display: -webkit-box;
  -webkit-line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 14px;
  border-top: 1px solid rgba(255, 255, 255, 0.07);

  .card-sender {
    font-size: 13px;
    color: rgba(148, 163, 184, 0.86);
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
  color: rgba(148, 163, 184, 0.8);
}

.like-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 12px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.05);
  color: rgba(248, 250, 252, 0.82);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    border-color: rgba($rose, 0.6);
    color: #ff9ec0;
  }

  &.liked {
    background: rgba($rose, 0.2);
    border-color: rgba($rose, 0.7);
    color: #ff85b3;
  }
}

// === Cocktails Grid ===
.cocktails-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 22px;
}

.cocktail-card {
  display: flex;
  flex-direction: column;
  border-radius: 20px;
  overflow: hidden;
  background: rgba(15, 15, 32, 0.84);
  border: 1px solid rgba(255, 255, 255, 0.1);
  cursor: pointer;
  transition: transform 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease;

  &:hover {
    transform: translateY(-4px);
    border-color: rgba($violet, 0.55);
    box-shadow: 0 20px 44px rgba(0, 0, 0, 0.48);
  }
}

.cocktail-visual {
  position: relative;
  height: 210px;
  background: radial-gradient(circle at 50% 35%, color-mix(in srgb, var(--drink-accent) 26%, #13122b), #080818);
  overflow: hidden;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    transition: transform 0.4s ease;
  }

  .cocktail-card:hover & img {
    transform: scale(1.04);
  }

  .abv-badge {
    position: absolute;
    top: 12px;
    left: 12px;
    padding: 4px 10px;
    border-radius: 999px;
    background: rgba(6, 6, 18, 0.74);
    backdrop-filter: blur(10px);
    border: 1px solid rgba(255, 255, 255, 0.14);
    font-size: 11px;
    color: rgba(248, 250, 252, 0.92);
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
    width: 130px;
    height: 130px;
    border-radius: 50%;
    background: radial-gradient(circle, var(--drink-accent), transparent 70%);
    opacity: 0.22;
    filter: blur(18px);
  }

  .art-glass-svg {
    width: 96px;
    height: 96px;
    position: relative;
    z-index: 1;
  }

  .art-caption {
    font-size: 11px;
    letter-spacing: 2px;
    text-transform: uppercase;
    color: rgba(226, 232, 240, 0.45);
  }
}

.cocktail-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 20px;
}

.cocktail-title-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;

  h3 {
    margin: 0;
    font-family: $serif-font;
    font-size: 19px;
    color: #fff;
  }

  .creator-tag {
    font-size: 12px;
    color: rgba(148, 163, 184, 0.75);
    white-space: nowrap;
  }
}

.cocktail-desc {
  margin: 0 0 14px;
  font-size: 13.5px;
  line-height: 1.7;
  color: rgba(203, 213, 225, 0.76);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.ingredient-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 16px;

  span {
    font-size: 11.5px;
    padding: 3px 9px;
    border-radius: 8px;
    background: rgba(255, 255, 255, 0.055);
    border: 1px solid rgba(255, 255, 255, 0.07);
    color: rgba(226, 232, 240, 0.82);
  }
}

.cocktail-footer {
  margin-top: auto;
  padding-top: 14px;
  border-top: 1px solid rgba(255, 255, 255, 0.07);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

// === Spirits Atlas ===
.spirits-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
}

.spirit-card {
  padding: 22px;
  border-radius: 18px;
  background: rgba(15, 15, 32, 0.75);
  border: 1px solid rgba(255, 255, 255, 0.09);
  cursor: pointer;
  transition: all 0.22s ease;

  &:hover {
    transform: translateY(-3px);
    border-color: rgba($amber, 0.45);
    background: rgba(22, 22, 46, 0.85);
  }
}

.spirit-head {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;

  .spirit-swatch {
    width: 34px;
    height: 34px;
    border-radius: 10px;
    background: radial-gradient(circle at 30% 30%, var(--spirit-color), rgba(255, 255, 255, 0.12));
    border: 1px solid rgba(255, 255, 255, 0.25);
    box-shadow: 0 0 16px color-mix(in srgb, var(--spirit-color) 40%, transparent);
    flex-shrink: 0;
  }

  h3 {
    margin: 0;
    font-size: 16px;
    color: #fff;
  }

  .spirit-en {
    font-size: 12px;
    color: rgba(148, 163, 184, 0.78);
  }

  .spirit-abv {
    margin-left: auto;
    font-size: 13px;
    font-weight: 600;
    color: $amber;
  }
}

.spirit-desc {
  margin: 0 0 14px;
  font-size: 13px;
  line-height: 1.65;
  color: rgba(203, 213, 225, 0.74);
}

.abv-meter {
  height: 4px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.08);
  overflow: hidden;
  margin-bottom: 14px;

  .abv-bar {
    height: 100%;
    border-radius: 999px;
    background: linear-gradient(90deg, $amber, $rose);
  }
}

.spirit-foot {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: rgba(148, 163, 184, 0.8);

  .spirit-link {
    color: $amber;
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
  height: 220px;
  border-radius: 20px;
  background: linear-gradient(90deg, rgba(255, 255, 255, 0.04) 25%, rgba(255, 255, 255, 0.08) 50%, rgba(255, 255, 255, 0.04) 75%);
  background-size: 200% 100%;
  animation: shimmer 1.4s infinite;

  &.tall {
    height: 360px;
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
  padding: 56px 24px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px dashed rgba(255, 255, 255, 0.14);

  p {
    margin: 0 0 16px;
    color: rgba(203, 213, 225, 0.72);
  }

  .reset-btn {
    padding: 8px 20px;
    border-radius: 999px;
    border: 1px solid rgba($rose, 0.5);
    background: rgba($rose, 0.15);
    color: #fff;
    cursor: pointer;
  }
}

// === Footer ===
.portal-footer {
  position: relative;
  z-index: 1;
  margin-top: 40px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(5, 5, 16, 0.85);
}

.footer-inner {
  max-width: 1240px;
  margin: 0 auto;
  padding: 44px 28px 28px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 24px;
}

.footer-brand {
  max-width: 420px;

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
      font-size: 16px;
      color: #fff;
    }
  }

  p {
    margin: 0;
    font-size: 13.5px;
    line-height: 1.7;
    color: rgba(148, 163, 184, 0.8);
  }
}

.footer-links {
  display: flex;
  flex-wrap: wrap;
  gap: 24px;

  a {
    font-size: 13.5px;
    color: rgba(203, 213, 225, 0.72);

    &:hover {
      color: $rose;
    }
  }
}

.footer-bottom {
  max-width: 1240px;
  margin: 0 auto;
  padding: 18px 28px 30px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  font-size: 12px;
  color: rgba(148, 163, 184, 0.6);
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
  background: rgba(3, 4, 12, 0.76);
  backdrop-filter: blur(10px);
}

.modal-panel {
  position: relative;
  width: 100%;
  max-width: 540px;
  max-height: 90vh;
  overflow-y: auto;
  padding: 28px;
  border-radius: 22px;
  background: rgba(13, 13, 28, 0.96);
  border: 1px solid rgba(255, 255, 255, 0.14);
  box-shadow: 0 24px 72px rgba(0, 0, 0, 0.7);

  &.wide {
    max-width: 580px;
  }
}

.modal-close {
  position: absolute;
  top: 14px;
  right: 14px;
  width: 34px;
  height: 34px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.06);
  color: rgba(226, 232, 240, 0.85);
  font-size: 20px;
  line-height: 1;
  cursor: pointer;

  &:hover {
    background: rgba(255, 255, 255, 0.14);
    color: #fff;
  }
}

.letter-sheet {
  padding: 30px;
  border-radius: 18px;
  background: linear-gradient(
    145deg,
    color-mix(in srgb, var(--sheet-color) 28%, #16132c),
    rgba(16, 15, 32, 0.96)
  );
  border: 1px solid rgba(255, 255, 255, 0.14);
  margin-bottom: 18px;
  margin-top: 8px;

  .sheet-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 18px;

    .sheet-to {
      font-size: 14px;
      font-weight: 600;
      color: #ffd1e0;
    }

    .sheet-style {
      font-size: 11px;
      padding: 2px 10px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.1);
      color: #fff;
    }
  }

  .sheet-content {
    font-family: $serif-font;
    font-size: 20px;
    line-height: 2;
    color: #fff;
    margin: 0 0 22px;
    white-space: pre-wrap;
  }

  .sheet-sign {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 13.5px;
    color: rgba(226, 232, 240, 0.78);

    small {
      color: rgba(148, 163, 184, 0.75);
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
    background: radial-gradient(circle, color-mix(in srgb, var(--drink-accent) 30%, #151430), #09091a);
    border: 1px solid rgba(255, 255, 255, 0.12);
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
    background: rgba($amber, 0.16);
    color: $amber;
    margin-bottom: 8px;
  }

  h2 {
    margin: 0 0 6px;
    font-family: $serif-font;
    font-size: 24px;
    color: #fff;
  }

  .modal-creator {
    margin: 0;
    font-size: 13px;
    color: rgba(148, 163, 184, 0.82);
  }
}

.modal-desc {
  margin: 0 0 18px;
  font-size: 14.5px;
  line-height: 1.8;
  color: rgba(226, 232, 240, 0.85);
}

.recipe-box {
  padding: 18px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.09);
  margin-bottom: 18px;

  h4 {
    margin: 0 0 12px;
    font-size: 14px;
    color: $amber;
  }

  .recipe-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;

    li {
      display: flex;
      justify-content: space-between;
      font-size: 13.5px;
      padding-bottom: 8px;
      border-bottom: 1px dashed rgba(255, 255, 255, 0.08);

      &:last-child {
        padding-bottom: 0;
        border-bottom: none;
      }

      .ing-name {
        color: #f8fafc;
      }

      .ing-amount {
        color: rgba(203, 213, 225, 0.75);
      }
    }
  }

  .recipe-empty {
    margin: 0;
    font-size: 13px;
    color: rgba(148, 163, 184, 0.78);
  }
}

.modal-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;

  .modal-views {
    font-size: 13px;
    color: rgba(148, 163, 184, 0.8);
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
    border: 1px solid rgba(255, 255, 255, 0.16);
    background: rgba(255, 255, 255, 0.06);
    color: #fff;
    font-size: 13px;
    cursor: pointer;
    transition: all 0.2s ease;

    &:hover {
      background: rgba(255, 255, 255, 0.12);
    }

    &.heart.liked,
    &.heart:hover {
      background: rgba($rose, 0.22);
      border-color: rgba($rose, 0.7);
      color: #ff9ec0;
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
  .nav-explore {
    display: none;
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
    padding: 12px 0 48px;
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
