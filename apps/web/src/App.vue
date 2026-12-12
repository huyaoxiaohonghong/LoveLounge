<template>
  <TurnstileGate @verified="handleGateVerified" />

  <div v-if="gatePassed" class="portal-page">
    <!-- Reading Progress Hairline -->
    <div class="scroll-progress" :style="{ transform: `scaleX(${scrollProgress})` }" aria-hidden="true"></div>

    <!-- Toast Notification -->
    <transition name="toast-pop">
      <div v-if="toast.visible" class="portal-toast" :class="toast.type" role="status">
        {{ toast.text }}
      </div>
    </transition>

    <!-- Subtle Nocturne Ambient Backdrop -->
    <div class="portal-backdrop" aria-hidden="true">
      <div class="nebula nebula-gold"></div>
      <div class="nebula nebula-rose"></div>
      <div class="film-grain"></div>
    </div>

    <!-- Quiet Sticky Nocturne Navigation (Synced from Stitch) -->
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
          <button
            v-if="siteInfo.allowPublicCardSubmit"
            type="button"
            class="nav-compose-link"
            @click="composerOpen = true"
          >
            写一封信
          </button>

          <button type="button" class="nav-matcher-cta" @click="matcherOpen = true">
            今晚喝什么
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
            今晚喝什么 · 微醺情绪匹配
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

      <!-- Asymmetric Editorial Salon Hero (7 / 5 Grid) -->
      <section class="hero-section">
        <div class="hero-grid">
          <div class="hero-copy">
            <div class="hero-edition">
              <span class="edition-dot"></span>
              <span class="edition-en">NOCTURNE EDITION · SALON NO. 02</span>
              <span class="edition-sep">/</span>
              <span class="edition-sub">免登录公开漫游</span>
            </div>

            <p class="hero-whisper">“Between Starlight &amp; Midnight Pours”</p>

            <h1 class="hero-title">
              在星河与微醺之间，<br />
              <span class="hero-accent">收藏每一封心动。</span>
            </h1>

            <p class="hero-desc">
              {{ siteInfo.description }}
              步入属于不眠者的深宵沙龙：漫游 3D 爱情星河、展读旅人寄出的无名信笺，在手工特调酒单里寻回微醺的共鸣。
            </p>

            <div class="hero-buttons">
              <button type="button" class="btn-hero primary" @click="scrollTo('galaxy')">
                <span>漫游 3D 爱情星河</span>
                <svg viewBox="0 0 24 24" class="ico" aria-hidden="true">
                  <path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </button>
              <button type="button" class="btn-hero outline" @click="drawSerendipity">
                <span>随机邂逅信笺</span>
              </button>
            </div>

            <!-- Horizontal Hairline Metrics Ledger Strip -->
            <div class="hero-metrics">
              <div class="metric-item">
                <strong>{{ padTwo(stats.loveCardCount) }}</strong>
                <span>公开信笺 · LETTERS</span>
              </div>
              <div class="metric-item">
                <strong>{{ padTwo(stats.cocktailCount) }}</strong>
                <span>原创特调 · POURS</span>
              </div>
              <div class="metric-item highlight">
                <strong>{{ stats.totalLikes.toLocaleString() }}</strong>
                <span>心动点赞 · RESONANCE</span>
              </div>
              <div class="metric-item">
                <strong>{{ padTwo(stats.baseCount) }}</strong>
                <span>馆藏基酒 · SPIRITS</span>
              </div>
            </div>
          </div>

          <!-- Museum-Framed Editorial Preview Stack -->
          <div class="hero-showcase">
            <article
              v-if="featuredCard"
              class="showcase-card letter-preview"
              :style="{ '--card-tint': featuredCard.backgroundColor || '#C95D74' }"
              @click="openCardDetail(featuredCard)"
            >
              <div class="wax-monogram">
                <span class="wax-dot"></span>
                <span>WAX · L-{{ padTwo(featuredCard.id) }}</span>
              </div>

              <div class="letter-preview-head">
                <span class="preview-recipient">致 {{ featuredCard.recipientName || '远方的你' }}</span>
                <span class="preview-date">{{ formatDate(featuredCard.createTime) || 'MIDNIGHT' }}</span>
              </div>

              <blockquote class="preview-quote">“{{ featuredCard.content }}”</blockquote>

              <div class="preview-footer">
                <span>{{ featuredCard.senderName }} · 留于深宵</span>
                <span class="read-link">♥ {{ featuredCard.likeCount }} 共鸣</span>
              </div>
            </article>

            <article
              v-if="featuredCocktail"
              class="showcase-card drink-preview"
              :style="{ '--drink-tint': featuredCocktail.baseColor || '#D8B27C' }"
              @click="openCocktailDetail(featuredCocktail)"
            >
              <div class="drink-preview-body">
                <div class="drink-mini-art" :class="{ 'has-poster': Boolean(featuredCocktail.imageUrl) }">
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
                  <span class="mini-abv">{{ featuredCocktail.alcoholContent }}%</span>
                </div>
                <div class="drink-preview-info">
                  <div class="drink-preview-top">
                    <h3>{{ featuredCocktail.name }}</h3>
                    <span class="head-pour-tag">HEAD POUR</span>
                  </div>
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

      <!-- Section 01: 3D Celestial Observatory -->
      <section id="galaxy" ref="galaxySectionRef" class="portal-section">
        <div class="section-head split">
          <div>
            <div class="section-eyebrow">
              <span>01 · CELESTIAL OBSERVATORY</span>
            </div>
            <h2>3D 爱情星河</h2>
          </div>
          <p>每一封恋爱卡片与每一杯深夜特调，都是悬于夜空中的一颗星宿。轻触节点，揭开深宵的浪漫故事。</p>
        </div>

        <PublicGalaxyCanvas
          v-if="galaxyMountReady"
          :love-cards="loveCards"
          :cocktails="cocktails"
          :loading="loading"
          @select-card="openCardDetail"
          @select-cocktail="openCocktailDetail"
        />
        <div v-else class="galaxy-lazy-placeholder" @click="galaxyMountReady = true">
          <span class="lazy-compass">✦</span>
          <p>星河观测台待命 · 轻触或下滑加载 3D 星图</p>
        </div>
      </section>

      <!-- Section 02: Epistolary Archive (Asymmetric Masonry Grid) -->
      <section id="cards" class="portal-section section-band">
        <div class="section-head split">
          <div>
            <div class="section-eyebrow">
              <span>02 · EPISTOLARY ARCHIVE</span>
            </div>
            <h2>恋爱卡片墙</h2>
            <p>每一封寄存于此的信函，都是城市未熄的余烬。支持按风格检索、点亮共鸣或匿名投递。</p>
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
                placeholder="搜索收信人、署名或心动字句..."
                aria-label="搜索恋爱卡片"
              />
            </div>
            <button
              v-if="siteInfo.allowPublicCardSubmit"
              type="button"
              class="section-primary-btn"
              @click="composerOpen = true"
            >
              写一封信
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

          <div class="sort-inline">
            <span class="sort-label">SORT:</span>
            <button
              type="button"
              class="sort-link"
              :class="{ active: cardSort === 'likes' }"
              @click="cardSort = 'likes'"
            >
              最高心动
            </button>
            <span class="sort-sep">/</span>
            <button
              type="button"
              class="sort-link"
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
            v-for="(card, idx) in filteredCards"
            :key="card.id"
            class="love-card-item"
            :class="{ 'featured-spread': idx === 0 && filteredCards.length > 1 }"
            :style="{ '--card-accent': card.backgroundColor || '#C95D74' }"
            @click="openCardDetail(card)"
          >
            <!-- Lead Featured Correspondence Header -->
            <div v-if="idx === 0 && filteredCards.length > 1" class="lead-card-head">
              <div class="lead-left">
                <span class="seal-medallion">封</span>
                <div>
                  <span class="card-index">FEATURED CORRESPONDENCE · NO. 01</span>
                  <h3 class="card-recipient-title">致 {{ card.recipientName || '远方的你' }}</h3>
                </div>
              </div>
              <span class="card-date-mono">{{ formatDate(card.createTime) || 'NOCTURNE' }}</span>
            </div>

            <!-- Standard Single-Column Editorial Header -->
            <template v-else>
              <div class="card-top">
                <span class="card-index">NO. {{ padTwo(idx + 1) }} · {{ getCardStyleLabel(card.cardStyle) }}</span>
                <i class="wax-dot-sm"></i>
              </div>
              <h3 class="card-recipient-title">致 {{ card.recipientName || '远方的你' }}</h3>
            </template>

            <p class="card-body">“{{ card.content }}”</p>

            <!-- Paired Cocktail Callout inside Lead Spread -->
            <div v-if="idx === 0 && filteredCards.length > 1 && card.pairedCocktail" class="lead-pairing-note">
              <span class="pairing-kicker">PAIRING POUR · 佐酒推荐</span>
              <p>{{ card.pairedCocktail.name }}（{{ card.pairedCocktail.baseName }}特调）</p>
            </div>

            <div class="card-footer">
              <span class="card-sender">{{ card.senderName }}</span>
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

      <!-- Section 03: Midnight Speakeasy Tasting Menu (2-Column Horizontal Cards) -->
      <section id="cocktails" class="portal-section">
        <div class="section-head split">
          <div>
            <div class="section-eyebrow">
              <span>03 · SIGNATURE POURS</span>
            </div>
            <h2>微醺酒单</h2>
            <p>每一款特调都记录着独一无二的基酒风骨与配料比例。点击酒单即可展读完整调酒手记。</p>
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
                placeholder="搜索酒名、风味或配料..."
                aria-label="搜索特调鸡尾酒"
              />
            </div>
            <button type="button" class="section-outline-btn" @click="matcherOpen = true">
              今晚喝什么 (Mood Matcher)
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
              全部特调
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

          <div class="sort-inline">
            <span class="sort-label">SORT:</span>
            <button
              type="button"
              class="sort-link"
              :class="{ active: cocktailSort === 'likes' }"
              @click="cocktailSort = 'likes'"
            >
              人气最高
            </button>
            <span class="sort-sep">/</span>
            <button
              type="button"
              class="sort-link"
              :class="{ active: cocktailSort === 'latest' }"
              @click="cocktailSort = 'latest'"
            >
              最新调制
            </button>
            <span class="sort-sep">/</span>
            <button
              type="button"
              class="sort-link"
              :class="{ active: cocktailSort === 'abv' }"
              @click="cocktailSort = 'abv'"
            >
              酒精度
            </button>
          </div>
        </div>

        <div v-if="loading" class="skeleton-grid two-col">
          <div v-for="n in 4" :key="n" class="skeleton-card tall"></div>
        </div>

        <div v-else-if="filteredCocktails.length === 0" class="empty-state">
          <p>该筛选条件下暂无公开特调，试试查看全部酒单。</p>
          <button type="button" class="reset-btn" @click="resetCocktailFilters">查看全部特调</button>
        </div>

        <div v-else class="cocktails-grid">
          <article
            v-for="(drink, idx) in filteredCocktails"
            :key="drink.id"
            class="cocktail-card"
            :style="{ '--drink-accent': drink.baseColor || '#D8B27C' }"
            @click="openCocktailDetail(drink)"
          >
            <!-- Left 40%: Pour Spec & Visual Frame -->
            <div class="cocktail-spec-col">
              <div class="spec-top">
                <span class="pour-no-pill">POUR NO. {{ padTwo(idx + 1) }}</span>
                <span class="abv-mono">ABV {{ drink.alcoholContent }}%</span>
              </div>

              <div class="cocktail-visual">
                <img
                  v-if="drink.imageUrl"
                  :src="resolveAssetUrl(drink.imageUrl)"
                  :alt="drink.name"
                  loading="lazy"
                />
                <div v-else class="cocktail-art-fallback">
                  <div class="art-ring">
                    <div class="art-glass-svg">
                      <CocktailGlassArt :base-en="drink.baseNameEn" :color="drink.baseColor" :uid="`grid-${drink.id}`" />
                    </div>
                  </div>
                  <span class="art-caption">{{ drink.baseNameEn || drink.baseName }}</span>
                </div>
              </div>

              <div v-if="drink.pairedCard" class="paired-bookmark">
                ♥ 羁绊信笺 · 致 {{ drink.pairedCard.recipientName || '远方的你' }}
              </div>
              <div v-else class="paired-bookmark muted">
                ✦ {{ drink.baseName }} · by {{ drink.creatorName }}
              </div>
            </div>

            <!-- Right 60%: Editorial Notes & Proportion Ledger -->
            <div class="cocktail-content">
              <div>
                <div class="cocktail-title-row">
                  <h3>{{ drink.name }}</h3>
                  <span class="creator-tag">{{ drink.baseName }}</span>
                </div>

                <p class="cocktail-desc">{{ drink.description || '一杯在深夜星河下缓缓绽放的微醺特调。' }}</p>

                <!-- Stitch Hairline Proportion Ledger -->
                <div class="proportion-ledger">
                  <div class="ledger-line">
                    <span>{{ drink.baseName }} ({{ drink.baseNameEn || 'Base' }})</span>
                    <strong>{{ drink.alcoholContent }}% ABV</strong>
                  </div>
                  <div
                    v-for="ing in drink.ingredients.slice(0, 3)"
                    :key="`${drink.id}-${ing.id}`"
                    class="ledger-line"
                  >
                    <span>{{ ing.name }}</span>
                    <strong>{{ ing.amount }} {{ ing.unit }}</strong>
                  </div>
                </div>
              </div>

              <div class="cocktail-footer">
                <span class="taste-cta">品尝特调 →</span>
                <div class="footer-right-stats">
                  <span class="stat-pill">{{ drink.viewCount }} 品鉴</span>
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
            </div>
          </article>
        </div>
      </section>

      <!-- Section 04: Cellar Spirits Atlas (Architectural Hairline Ledger) -->
      <section id="spirits" class="portal-section section-band">
        <div class="section-head split">
          <div>
            <div class="section-eyebrow">
              <span>04 · SPIRITS ARCHIVE</span>
            </div>
            <h2>基酒图鉴</h2>
          </div>
          <p>六大经典烈酒基酒构成微醺酒馆的灵魂骨架。点击任意行即可在上方酒单定位对应特调。</p>
        </div>

        <div class="spirits-ledger">
          <div
            v-for="(base, idx) in bases"
            :key="base.id"
            class="spirit-ledger-row"
            :style="{ '--spirit-color': base.color === '#FFFFFF' ? '#D8B27C' : base.color }"
            @click="selectSpiritAndScroll(base.id)"
          >
            <div class="spirit-id-col">
              <span class="spirit-no">{{ padTwo(idx + 1) }}</span>
              <span class="spirit-medallion"></span>
              <div class="spirit-title-wrap">
                <h3>{{ base.name }}</h3>
                <span class="spirit-en">{{ base.nameEn }} · {{ base.alcoholContent }}% vol</span>
              </div>
            </div>

            <div class="spirit-intensity-col">
              <span class="intensity-label">INTENSITY</span>
              <div class="abv-meter">
                <div class="abv-bar" :style="{ width: `${Math.min(100, (base.alcoholContent / 60) * 100)}%` }"></div>
              </div>
              <span class="abv-val">{{ base.alcoholContent }}%</span>
            </div>

            <p class="spirit-desc">{{ base.description }}</p>

            <span class="spirit-link">查看 {{ countCocktailsByBase(base.id) }} 款特调 →</span>
          </div>
        </div>
      </section>
    </main>

    <!-- Minimal Salon Footer -->
    <footer class="portal-footer">
      <div class="footer-inner">
        <div class="footer-brand">
          <div class="brand-row">
            <img src="@/assets/logo.svg" alt="LoveLounge" />
            <div>
              <strong>{{ siteInfo.name }} · 恋与酒歌</strong>
              <span class="footer-edition">NOCTURNE EDITORIAL SALON · EDITION NO. 02</span>
            </div>
          </div>
          <p>“在深宵的静默中，将心事交付星汉与冰块。”免登录公开访问，随时分享给想念的人。</p>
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
            <button
              v-if="activeCocktail.imageUrl"
              type="button"
              class="cocktail-poster-trigger"
              title="点击放大查看完整海报卡片"
              @click="openPosterPreview(activeCocktail)"
            >
              <img
                :src="resolveAssetUrl(activeCocktail.imageUrl)"
                :alt="activeCocktail.name"
              />
              <span class="poster-zoom-badge">放大海报</span>
            </button>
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
                v-if="activeCocktail.imageUrl"
                type="button"
                class="modal-btn"
                @click="openPosterPreview(activeCocktail)"
              >
                放大原图海报
              </button>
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
      v-if="composerOpen"
      :open="composerOpen"
      :auto-approve="siteInfo.publicCardAutoApprove"
      :turnstile-enabled="turnstileEnabled"
      :turnstile-sitekey="turnstileSitekey"
      @close="composerOpen = false"
      @submitted="handleLetterSubmitted"
    />

    <!-- Fullscreen 3:4 Cocktail Poster Lightbox -->
    <transition name="modal-fade">
      <div
        v-if="posterPreview"
        class="poster-lightbox-backdrop"
        role="dialog"
        aria-modal="true"
        :aria-label="`${posterPreview.title} 海报预览`"
        @click.self="posterPreview = null"
      >
        <div class="poster-lightbox-shell">
          <button
            type="button"
            class="poster-lightbox-close"
            aria-label="关闭海报预览"
            @click="posterPreview = null"
          >
            ×
          </button>
          <img
            :src="posterPreview.url"
            :alt="posterPreview.title"
            class="poster-lightbox-img"
          />
          <div class="poster-lightbox-bar">
            <span>{{ posterPreview.title }} · BANANA 3 COLLECTOR EDITION</span>
            <a
              :href="posterPreview.url"
              :download="posterPreview.filename"
              target="_blank"
              rel="noopener"
              class="poster-download-link"
            >
              保存 3:4 原图海报 ↓
            </a>
          </div>
        </div>
      </div>
    </transition>

    <!-- Interactive Midnight Sommelier Mood Matcher -->
    <MoodMatcherModal
      v-if="matcherOpen"
      :open="matcherOpen"
      @close="matcherOpen = false"
      @open-cocktail="handleMatcherOpenCocktail"
      @open-card="handleMatcherOpenCard"
      @download-cocktail-poster="handleDownloadCocktailPoster"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import CocktailGlassArt from '@/components/CocktailGlassArt.vue'
import TurnstileGate from '@/components/TurnstileGate.vue'

const PublicGalaxyCanvas = defineAsyncComponent(() => import('@/components/PublicGalaxyCanvas.vue'))
const SubmitLetterModal = defineAsyncComponent(() => import('@/components/SubmitLetterModal.vue'))
const MoodMatcherModal = defineAsyncComponent(() => import('@/components/MoodMatcherModal.vue'))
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

const gatePassed = ref(false)
const turnstileEnabled = ref(false)
const turnstileSitekey = ref((import.meta.env.VITE_TURNSTILE_SITEKEY || '').trim())
const loading = ref(true)
const loadError = ref('')
const isScrolled = ref(false)
const scrollProgress = ref(0)
const activeSection = ref<string>('galaxy')
const mobileMenuOpen = ref(false)
const composerOpen = ref(false)
const matcherOpen = ref(false)
const exportingPoster = ref(false)
const galaxySectionRef = ref<HTMLElement | null>(null)
const galaxyMountReady = ref(false)
const likingCardIds = new Set<number>()
const likingCocktailIds = new Set<number>()
let galaxyObserver: IntersectionObserver | null = null
let scrollRafId: number | null = null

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
const posterPreview = ref<{ url: string; title: string; filename: string } | null>(null)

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

function padTwo(n: number): string {
  return String(Math.max(0, Math.floor(n || 0))).padStart(2, '0')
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
  if (id === 'galaxy') {
    galaxyMountReady.value = true
  }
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
  posterPreview.value = null
  activeCocktail.value = drink
  syncShareQuery('cocktail', drink.id)
  drink.viewCount += 1
  stats.value.totalViews += 1
  recordPublicCocktailView(drink.id)
}

function openPosterPreview(drink: PublicCocktailCreation) {
  const url = resolveAssetUrl(drink.imageUrl)
  if (!url) return
  posterPreview.value = {
    url,
    title: drink.name,
    filename: `lovelounge-cocktail-${drink.id}-poster.jpg`
  }
}

function closeModals() {
  posterPreview.value = null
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
    const { downloadLoveCardPoster } = await import('@/utils/poster')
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
    const { downloadCocktailPoster } = await import('@/utils/poster')
    await downloadCocktailPoster(drink, siteInfo.value.name, resolveAssetUrl(drink.imageUrl))
    showToast('微醺酒单海报已保存为 PNG ✦')
  } catch (err) {
    showToast(err instanceof Error ? err.message : '海报保存失败', 'warn')
  } finally {
    exportingPoster.value = false
  }
}

async function handleLikeCard(card: PublicLoveCard) {
  if (likingCardIds.has(card.id)) return
  likingCardIds.add(card.id)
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
  } finally {
    likingCardIds.delete(card.id)
  }
}

async function handleLikeCocktail(drink: PublicCocktailCreation) {
  if (likingCocktailIds.has(drink.id)) return
  likingCocktailIds.add(drink.id)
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
  } finally {
    likingCocktailIds.delete(drink.id)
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

function updateScrollMetrics() {
  scrollRafId = null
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

function handleScroll() {
  if (scrollRafId !== null) return
  scrollRafId = window.requestAnimationFrame(updateScrollMetrics)
}

watch(galaxySectionRef, (el) => {
  if (!el || galaxyMountReady.value) return
  if (!('IntersectionObserver' in window)) {
    galaxyMountReady.value = true
    return
  }
  galaxyObserver?.disconnect()
  galaxyObserver = new IntersectionObserver(
    (entries) => {
      if (entries[0]?.isIntersecting) {
        galaxyMountReady.value = true
        galaxyObserver?.disconnect()
        galaxyObserver = null
      }
    },
    { rootMargin: '240px 0px' }
  )
  galaxyObserver.observe(el)
})

function handleKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    if (posterPreview.value) {
      posterPreview.value = null
      return
    }
    closeModals()
  }
}

function handleGateVerified(payload: { enabled: boolean; sitekey: string }) {
  turnstileEnabled.value = payload.enabled
  if (payload.sitekey) {
    turnstileSitekey.value = payload.sitekey
  }
  if (!gatePassed.value) {
    gatePassed.value = true
    fetchPortal()
  }
}

onMounted(() => {
  window.addEventListener('scroll', handleScroll, { passive: true })
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.clearTimeout(toastTimer)
  if (scrollRafId !== null) {
    window.cancelAnimationFrame(scrollRafId)
    scrollRafId = null
  }
  galaxyObserver?.disconnect()
  galaxyObserver = null
  window.removeEventListener('scroll', handleScroll)
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<style lang="scss" scoped>
// LoveLounge · Nocturne Editorial Salon v2 (Synced from Stitch)
$serif: 'Playfair Display', 'Noto Serif SC', 'Songti SC', Georgia, serif;
$sans: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'PingFang SC', sans-serif;
$mono: 'JetBrains Mono', 'SF Mono', ui-monospace, monospace;

$canvas: #0c0b0a;
$surface: #141210;
$elevated: #1c1916;
$highest: #25211d;
$border: #27231e;
$ivory: #f4ede3;
$muted: #b3a89a;
$dim: #7a7066;
$gold: #d8b27c;
$gold-hover: #e4c28f;
$on-primary: #120f0c;
$rose: #c95d74;
$rose-soft: #e395a6;
$bronze: #8f8272;

.portal-page {
  position: relative;
  min-height: 100vh;
  background: $canvas;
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
  background: linear-gradient(90deg, $gold, $rose);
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
  top: 88px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 300;
  padding: 10px 22px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  color: $ivory;
  background: rgba(20, 18, 16, 0.96);
  backdrop-filter: blur(14px);
  border: 1px solid rgba($gold, 0.48);
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.65);

  &.warn {
    border-color: rgba($rose, 0.65);
    color: #f6c9d3;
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

// === Restrained Nocturne Ambient Backdrop ===
.portal-backdrop {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  overflow: hidden;

  .nebula {
    position: absolute;
    border-radius: 50%;
    filter: blur(140px);
  }

  .nebula-gold {
    width: 560px;
    height: 560px;
    top: -160px;
    right: -60px;
    background: radial-gradient(circle, rgba($gold, 0.08) 0%, transparent 72%);
  }

  .nebula-rose {
    width: 440px;
    height: 440px;
    top: 42%;
    left: -160px;
    background: radial-gradient(circle, rgba($rose, 0.06) 0%, transparent 72%);
  }

  .film-grain {
    position: absolute;
    inset: 0;
    opacity: 0.028;
    background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
  }
}

// === Quiet Sticky Navigation (Synced from Stitch) ===
.portal-nav {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
  background: rgba(12, 11, 10, 0.84);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border-bottom: 1px solid $border;
  transition: background 0.24s ease, border-color 0.24s ease;

  &.scrolled {
    background: rgba(12, 11, 10, 0.94);
    border-bottom-color: rgba($gold, 0.2);
  }
}

.nav-inner {
  max-width: 1280px;
  margin: 0 auto;
  height: 76px;
  padding: 0 32px;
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
    width: 38px;
    height: 38px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: $surface;
    border: 1px solid rgba($gold, 0.3);

    img {
      width: 22px;
      height: 22px;
    }
  }

  .brand-text {
    display: flex;
    flex-direction: column;
    line-height: 1.15;

    strong {
      font-family: $serif;
      font-size: 18px;
      font-weight: 600;
      letter-spacing: 0.4px;
      color: $ivory;
    }

    small {
      font-family: $serif;
      font-size: 11px;
      color: $dim;
      letter-spacing: 0.2em;
      margin-top: 2px;
    }
  }
}

.nav-links {
  display: flex;
  align-items: center;
  gap: 34px;

  a {
    padding: 6px 0;
    color: $muted;
    font-size: 12.5px;
    letter-spacing: 0.1em;
    border-bottom: 1px solid transparent;
    transition: color 0.2s ease, border-color 0.2s ease;

    &:hover {
      color: $gold;
    }

    &.active {
      color: $gold;
      font-weight: 500;
      border-bottom-color: $gold;
    }
  }
}

.nav-actions {
  display: flex;
  align-items: center;
  gap: 14px;
}

.nav-compose-link {
  padding: 8px 12px;
  border: none;
  background: transparent;
  color: $muted;
  font-size: 12.5px;
  letter-spacing: 0.06em;
  cursor: pointer;
  transition: color 0.2s ease;

  &:hover {
    color: $ivory;
  }
}

.nav-matcher-cta {
  padding: 9px 18px;
  border-radius: 6px;
  border: none;
  background: $gold;
  color: $on-primary;
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: 0.06em;
  cursor: pointer;
  transition: background 0.2s ease, transform 0.2s ease;

  &:hover {
    background: $gold-hover;
    transform: translateY(-1px);
  }
}

.mobile-menu-btn {
  display: none;
  width: 38px;
  height: 38px;
  border-radius: 8px;
  border: 1px solid $border;
  background: $surface;
  color: $ivory;
  cursor: pointer;
}

.mobile-nav {
  display: flex;
  flex-direction: column;
  padding: 14px 24px 22px;
  background: $surface;
  border-bottom: 1px solid $border;
  gap: 12px;

  a {
    color: $muted;
    font-size: 14.5px;
    padding: 6px 0;

    &.active {
      color: $gold;
    }
  }
}

.mobile-matcher-btn {
  margin-top: 6px;
  padding: 10px 14px;
  border-radius: 8px;
  border: none;
  background: $gold;
  color: $on-primary;
  font-size: 13.5px;
  font-weight: 600;
  text-align: center;
  cursor: pointer;
}

.mobile-compose-btn {
  padding: 10px 14px;
  border-radius: 8px;
  border: 1px solid rgba($gold, 0.42);
  background: transparent;
  color: $gold;
  font-size: 13.5px;
  font-weight: 500;
  text-align: center;
  cursor: pointer;
}

// === Main Container ===
.portal-main {
  position: relative;
  z-index: 1;
  padding-top: 76px;
}

.load-error-banner {
  max-width: 1280px;
  margin: 20px auto 0;
  padding: 14px 24px;
  border-radius: 10px;
  background: rgba($rose, 0.12);
  border: 1px solid rgba($rose, 0.42);
  color: #f6c9d3;
  font-size: 13.5px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;

  .retry-btn {
    padding: 7px 16px;
    border-radius: 6px;
    border: 1px solid rgba($gold, 0.5);
    background: $elevated;
    color: $gold;
    font-size: 12.5px;
    cursor: pointer;
  }
}

// === Asymmetric Editorial Hero (7 / 5 Grid) ===
.hero-section {
  border-bottom: 1px solid $border;
  padding: 52px 32px 76px;
}

.hero-grid {
  max-width: 1216px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  gap: 52px;
  align-items: center;
}

.hero-edition {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 22px;

  .edition-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: $gold;
    box-shadow: 0 0 8px rgba($gold, 0.7);
  }

  .edition-en {
    font-family: $mono;
    font-size: 11px;
    letter-spacing: 0.24em;
    color: $gold;
    font-weight: 500;
  }

  .edition-sep {
    color: $border;
  }

  .edition-sub {
    font-family: $serif;
    font-style: italic;
    font-size: 12px;
    color: $dim;
    letter-spacing: 0.06em;
  }
}

.hero-whisper {
  font-family: $serif;
  font-style: italic;
  font-size: 17px;
  color: rgba($gold, 0.82);
  letter-spacing: 0.03em;
  margin: 0 0 10px;
}

.hero-title {
  font-family: $serif;
  font-size: clamp(34px, 4.2vw, 52px);
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: -0.015em;
  margin: 0 0 22px;
  color: $ivory;

  .hero-accent {
    color: $gold;
    font-style: italic;
  }
}

.hero-desc {
  font-size: 15px;
  line-height: 1.85;
  color: $muted;
  max-width: 540px;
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
  gap: 9px;
  padding: 13px 24px;
  border-radius: 6px;
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: 0.1em;
  cursor: pointer;
  transition: all 0.22s ease;

  &.primary {
    border: 1px solid $gold;
    background: $gold;
    color: $on-primary;

    &:hover {
      background: $gold-hover;
      transform: translateY(-1px);
    }
  }

  &.outline {
    border: 1px solid rgba($gold, 0.42);
    background: transparent;
    color: $gold;

    &:hover {
      border-color: $gold;
      background: rgba($gold, 0.08);
    }
  }
}

// Horizontal Hairline Metrics Ledger Strip
.hero-metrics {
  padding-top: 28px;
  border-top: 1px solid $border;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 20px;

  .metric-item {
    display: flex;
    flex-direction: column;
    gap: 4px;

    &:not(:first-child) {
      border-left: 1px solid $border;
      padding-left: 20px;
    }

    strong {
      font-family: $mono;
      font-size: 24px;
      font-weight: 600;
      font-variant-numeric: tabular-nums;
      letter-spacing: -0.02em;
      color: $ivory;
      line-height: 1.1;
    }

    span {
      font-size: 10.5px;
      letter-spacing: 0.08em;
      color: $dim;
    }

    &.highlight strong {
      color: $gold;
    }
  }
}

// === Hero Right Museum-Framed Showcase ===
.hero-showcase {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.showcase-card {
  position: relative;
  border-radius: 12px;
  cursor: pointer;
  transition: transform 0.24s ease, border-color 0.24s ease, box-shadow 0.24s ease;

  &:hover {
    transform: translateY(-3px);
    border-color: rgba($gold, 0.5);
    box-shadow: 0 20px 48px rgba(0, 0, 0, 0.52);
  }

  &.letter-preview {
    padding: 26px 28px;
    background: $surface;
    border: 1px solid rgba($gold, 0.28);
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.45);
  }

  &.drink-preview {
    padding: 22px 24px;
    background: $elevated;
    border: 1px solid $border;
  }
}

.wax-monogram {
  position: absolute;
  top: -13px;
  right: 22px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 4px 12px;
  border-radius: 999px;
  background: $elevated;
  border: 1px solid rgba($rose, 0.5);
  font-family: $mono;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.14em;
  color: $ivory;

  .wax-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--card-tint, $rose);
  }
}

.letter-preview-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 12px;
  margin-bottom: 14px;
  border-bottom: 1px solid $border;

  .preview-recipient {
    font-family: $serif;
    font-size: 14.5px;
    font-weight: 600;
    color: $ivory;
  }

  .preview-date {
    font-family: $mono;
    font-size: 11px;
    color: $dim;
  }
}

.preview-quote {
  margin: 0 0 16px;
  padding: 4px 0 4px 16px;
  border-left: 2px solid rgba($gold, 0.45);
  font-family: $serif;
  font-style: italic;
  font-size: 15px;
  line-height: 1.85;
  color: $muted;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.preview-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 12px;
  border-top: 1px solid rgba($border, 0.8);
  font-size: 11.5px;
  color: $dim;

  .read-link {
    font-family: $mono;
    color: $rose;
    font-weight: 500;
  }
}

.drink-preview-body {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}

.drink-mini-art {
  width: 68px;
  min-height: 82px;
  flex-shrink: 0;
  border-radius: 8px;
  background: $surface;
  border: 1px solid $border;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  overflow: hidden;
  padding: 6px;

  &.has-poster {
    position: relative;
    width: 78px;
    aspect-ratio: 3 / 4;
    min-height: 0;
    padding: 0;
    border-color: rgba($gold, 0.34);

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      border-radius: 7px;
    }

    .mini-abv {
      position: absolute;
      right: 4px;
      bottom: 4px;
      padding: 1px 5px;
      border-radius: 4px;
      background: rgba(12, 11, 10, 0.86);
      color: $gold;
      border: 1px solid rgba($gold, 0.3);
      font-size: 9.5px;
      line-height: 1.3;
    }
  }

  img {
    width: 100%;
    height: 60px;
    object-fit: cover;
    border-radius: 4px;
  }

  .mini-glass-svg {
    width: 44px;
    height: 44px;
  }

  .mini-abv {
    font-family: $mono;
    font-size: 10px;
    font-weight: 600;
    color: $dim;
  }
}

.drink-preview-info {
  flex: 1;
  min-width: 0;

  .drink-preview-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 5px;

    h3 {
      margin: 0;
      font-family: $serif;
      font-size: 16px;
      font-weight: 600;
      color: $ivory;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .head-pour-tag {
      flex-shrink: 0;
      font-family: $mono;
      font-size: 9.5px;
      letter-spacing: 0.08em;
      padding: 2px 8px;
      border-radius: 4px;
      background: rgba($gold, 0.12);
      border: 1px solid rgba($gold, 0.25);
      color: $gold;
    }
  }

  p {
    margin: 0 0 10px;
    font-size: 12.5px;
    line-height: 1.6;
    color: $dim;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
}

.drink-preview-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;

  span {
    font-family: $mono;
    font-size: 10px;
    padding: 3px 8px;
    border-radius: 4px;
    background: $surface;
    border: 1px solid $border;
    color: $muted;
  }
}

// === Sections Common ===
.portal-section {
  padding: 72px 32px;
  scroll-margin-top: 76px;
  border-bottom: 1px solid $border;

  > * {
    max-width: 1216px;
    margin-left: auto;
    margin-right: auto;
  }

  &.section-band {
    background: rgba(20, 18, 16, 0.36);
  }
}

.section-head {
  margin-bottom: 32px;

  &.split {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    flex-wrap: wrap;
    gap: 20px;
  }

  .section-eyebrow {
    margin-bottom: 8px;

    span {
      font-family: $mono;
      font-size: 11px;
      font-weight: 500;
      letter-spacing: 0.22em;
      color: $gold;
      text-transform: uppercase;
    }
  }

  h2 {
    font-family: $serif;
    font-size: clamp(26px, 3vw, 36px);
    font-weight: 600;
    margin: 0 0 8px;
    color: $ivory;
  }

  p {
    margin: 0;
    font-size: 13.5px;
    line-height: 1.75;
    color: $muted;
    max-width: 520px;
  }
}

.section-tools {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px;
}

.section-search {
  position: relative;
  width: 268px;
  max-width: 100%;

  .search-icon {
    position: absolute;
    left: 12px;
    top: 50%;
    transform: translateY(-50%);
    width: 15px;
    height: 15px;
    color: $dim;
  }

  input {
    width: 100%;
    height: 38px;
    padding: 0 14px 0 36px;
    border-radius: 6px;
    border: 1px solid $border;
    background: $elevated;
    color: $ivory;
    font-size: 12.5px;
    outline: none;
    transition: border-color 0.2s ease;

    &::placeholder {
      color: $dim;
    }

    &:focus {
      border-color: rgba($gold, 0.6);
    }
  }
}

.section-primary-btn {
  height: 38px;
  padding: 0 16px;
  border-radius: 6px;
  border: none;
  background: $gold;
  color: $on-primary;
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: 0.05em;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.2s ease;

  &:hover {
    background: $gold-hover;
  }
}

.section-outline-btn {
  height: 38px;
  padding: 0 16px;
  border-radius: 6px;
  border: 1px solid rgba($gold, 0.48);
  background: transparent;
  color: $gold;
  font-size: 12.5px;
  font-weight: 500;
  letter-spacing: 0.04em;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s ease;

  &:hover {
    background: $gold;
    color: $on-primary;
  }
}

.filter-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 14px;
  padding-bottom: 20px;
  margin-bottom: 28px;
  border-bottom: 1px solid rgba($border, 0.8);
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
  padding: 6px 15px;
  border-radius: 999px;
  border: 1px solid $border;
  background: $elevated;
  color: $muted;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;

  .spirit-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    display: inline-block;
    border: 1px solid rgba(255, 255, 255, 0.28);
  }

  &:hover {
    color: $ivory;
    border-color: rgba($gold, 0.45);
  }

  &.active {
    background: $gold;
    border-color: $gold;
    color: $on-primary;
    font-weight: 600;
  }
}

.sort-inline {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: $dim;

  .sort-label {
    font-family: $mono;
    font-size: 10.5px;
    letter-spacing: 0.12em;
  }

  .sort-sep {
    color: $border;
  }

  .sort-link {
    border: none;
    background: transparent;
    color: $dim;
    font-size: 12px;
    cursor: pointer;
    padding: 2px 4px;
    transition: color 0.2s ease;

    &:hover {
      color: $ivory;
    }

    &.active {
      color: $gold;
      font-weight: 600;
    }
  }
}

// === Section 02: Asymmetric Editorial Masonry Love Cards ===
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
  padding: 24px;
  min-height: 230px;
  border-radius: 12px;
  background: $surface;
  border: 1px solid $border;
  cursor: pointer;
  transition: transform 0.22s ease, border-color 0.22s ease, box-shadow 0.22s ease;

  &:hover {
    transform: translateY(-3px);
    border-color: rgba($gold, 0.42);
    box-shadow: 0 18px 40px rgba(0, 0, 0, 0.45);
  }

  &.featured-spread {
    grid-column: span 2;
    padding: 30px 32px;
    border-color: rgba($gold, 0.34);

    .card-body {
      font-size: 17px;
      line-height: 1.9;
      -webkit-line-clamp: 5;
    }
  }
}

.lead-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding-bottom: 16px;
  margin-bottom: 18px;
  border-bottom: 1px solid $border;

  .lead-left {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .seal-medallion {
    width: 34px;
    height: 34px;
    border-radius: 50%;
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: rgba($rose, 0.14);
    border: 1px solid rgba($rose, 0.42);
    font-family: $serif;
    font-size: 12.5px;
    font-weight: 700;
    color: $rose;
  }

  .card-date-mono {
    font-family: $mono;
    font-size: 11px;
    color: $dim;
    white-space: nowrap;
  }
}

.card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
}

.card-index {
  display: block;
  font-family: $mono;
  font-size: 10px;
  letter-spacing: 0.16em;
  color: $gold;
}

.wax-dot-sm {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--card-accent, $rose);
}

.card-recipient-title {
  margin: 2px 0 10px;
  font-family: $serif;
  font-size: 16.5px;
  font-weight: 600;
  color: $ivory;
}

.card-body {
  font-family: $serif;
  font-style: italic;
  font-size: 14.5px;
  line-height: 1.85;
  color: $muted;
  margin: 0 0 20px;
  display: -webkit-box;
  -webkit-line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.lead-pairing-note {
  padding: 12px 16px;
  margin-bottom: 18px;
  border-radius: 8px;
  background: rgba(28, 25, 22, 0.75);
  border-left: 2px solid rgba($gold, 0.5);

  .pairing-kicker {
    display: block;
    font-family: $mono;
    font-size: 9.5px;
    letter-spacing: 0.16em;
    color: $gold;
    margin-bottom: 4px;
  }

  p {
    margin: 0;
    font-size: 13px;
    color: $ivory;
  }
}

.card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 14px;
  border-top: 1px solid rgba($border, 0.8);

  .card-sender {
    font-family: $mono;
    font-size: 11px;
    color: $dim;
  }

  .card-actions {
    display: flex;
    align-items: center;
    gap: 12px;
  }
}

.stat-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-family: $mono;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  color: $dim;
}

.like-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid rgba($rose, 0.34);
  background: rgba($rose, 0.1);
  color: $rose-soft;
  font-family: $mono;
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover,
  &.liked {
    background: $rose;
    border-color: $rose;
    color: #fff;
  }
}

// === Section 03: Two-Column Horizontal Tasting Menu Cards ===
.cocktails-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24px;
}

.cocktail-card {
  display: grid;
  grid-template-columns: minmax(0, 42%) minmax(0, 58%);
  gap: 22px;
  padding: 24px;
  border-radius: 12px;
  background: $surface;
  border: 1px solid $border;
  cursor: pointer;
  transition: transform 0.22s ease, border-color 0.22s ease, box-shadow 0.22s ease;

  &:hover {
    transform: translateY(-3px);
    border-color: rgba($gold, 0.44);
    box-shadow: 0 20px 46px rgba(0, 0, 0, 0.48);
  }
}

.cocktail-spec-col {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding-right: 20px;
  border-right: 1px solid $border;

  .spec-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 14px;
  }

  .pour-no-pill {
    font-family: $mono;
    font-size: 9.5px;
    letter-spacing: 0.1em;
    padding: 2px 8px;
    border-radius: 4px;
    background: rgba($gold, 0.1);
    border: 1px solid rgba($gold, 0.24);
    color: $gold;
  }

  .abv-mono {
    font-family: $mono;
    font-size: 11.5px;
    font-weight: 600;
    color: $ivory;
  }
}

.cocktail-visual {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  aspect-ratio: 3 / 4;
  width: 100%;
  max-width: 210px;
  margin: 4px auto 14px;
  border-radius: 10px;
  background: #0c0b0a;
  border: 1px solid rgba($gold, 0.32);
  box-shadow: 0 14px 32px rgba(0, 0, 0, 0.45);
  overflow: hidden;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    border-radius: 0;
    border: none;
    display: block;
    transition: transform 0.35s ease;
  }

  .cocktail-card:hover & img {
    transform: scale(1.03);
  }
}

.cocktail-art-fallback {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 12px 0;

  .art-ring {
    width: 96px;
    height: 96px;
    border-radius: 50%;
    background: radial-gradient(circle, color-mix(in srgb, var(--drink-accent) 22%, #1c1916), #0c0b0a);
    border: 1px solid rgba($gold, 0.28);
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .art-glass-svg {
    width: 68px;
    height: 68px;
  }

  .art-caption {
    font-family: $mono;
    font-size: 10px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: $dim;
  }
}

.paired-bookmark {
  font-family: $serif;
  font-size: 11.5px;
  color: $rose-soft;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;

  &.muted {
    font-family: $mono;
    font-size: 10.5px;
    color: $dim;
  }
}

.cocktail-content {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-width: 0;
}

.cocktail-title-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 6px;

  h3 {
    margin: 0;
    font-family: $serif;
    font-size: 19px;
    font-weight: 600;
    color: $ivory;
  }

  .creator-tag {
    font-family: $mono;
    font-size: 10.5px;
    color: $gold;
    white-space: nowrap;
  }
}

.cocktail-desc {
  margin: 0 0 14px;
  font-size: 12.5px;
  line-height: 1.7;
  color: $muted;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.proportion-ledger {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 14px;
  font-family: $mono;
  font-size: 11px;

  .ledger-line {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 12px;
    padding-bottom: 5px;
    border-bottom: 1px solid rgba($border, 0.65);

    &:last-child {
      border-bottom: none;
      padding-bottom: 0;
    }

    span {
      color: $dim;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    strong {
      color: $ivory;
      font-weight: 500;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
  }
}

.cocktail-footer {
  margin-top: auto;
  padding-top: 12px;
  border-top: 1px solid rgba($border, 0.8);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;

  .taste-cta {
    font-size: 12px;
    font-weight: 500;
    color: $gold;
    letter-spacing: 0.04em;
  }

  .footer-right-stats {
    display: flex;
    align-items: center;
    gap: 10px;
  }
}

// === Section 04: Architectural Hairline Spirits Ledger (Zero heavy boxes) ===
.spirits-ledger {
  border-top: 1px solid $border;
  border-bottom: 1px solid $border;
}

.spirit-ledger-row {
  display: grid;
  grid-template-columns: minmax(230px, 1.1fr) minmax(180px, 0.95fr) minmax(200px, 1.35fr) auto;
  align-items: center;
  gap: 24px;
  padding: 20px 12px;
  border-bottom: 1px solid rgba($border, 0.72);
  cursor: pointer;
  border-radius: 6px;
  transition: background 0.2s ease;

  &:last-child {
    border-bottom: none;
  }

  &:hover {
    background: rgba(28, 25, 22, 0.52);

    .spirit-link {
      text-decoration: underline;
    }
  }
}

.spirit-id-col {
  display: flex;
  align-items: center;
  gap: 14px;

  .spirit-no {
    font-family: $mono;
    font-size: 13px;
    color: $dim;
    width: 22px;
  }

  .spirit-medallion {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    flex-shrink: 0;
    background: var(--spirit-color);
    box-shadow: 0 0 10px color-mix(in srgb, var(--spirit-color) 55%, transparent);
  }

  .spirit-title-wrap {
    h3 {
      margin: 0;
      font-family: $serif;
      font-size: 16px;
      font-weight: 600;
      color: $ivory;
    }

    .spirit-en {
      font-family: $mono;
      font-size: 11px;
      color: $dim;
    }
  }
}

.spirit-intensity-col {
  display: flex;
  align-items: center;
  gap: 10px;

  .intensity-label {
    font-family: $mono;
    font-size: 9.5px;
    letter-spacing: 0.12em;
    color: $dim;
  }

  .abv-meter {
    flex: 1;
    height: 5px;
    border-radius: 999px;
    background: $elevated;
    overflow: hidden;

    .abv-bar {
      height: 100%;
      border-radius: 999px;
      background: $gold;
    }
  }

  .abv-val {
    font-family: $mono;
    font-size: 11.5px;
    font-weight: 600;
    color: $gold;
    min-width: 34px;
    text-align: right;
  }
}

.spirit-desc {
  margin: 0;
  font-size: 12.5px;
  line-height: 1.65;
  color: $muted;
}

.spirit-link {
  font-family: $mono;
  font-size: 11.5px;
  color: $gold;
  white-space: nowrap;
}

// === Skeleton & Empty ===
.skeleton-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;

  &.two-col {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.skeleton-card {
  height: 220px;
  border-radius: 12px;
  background: linear-gradient(90deg, $surface 25%, $elevated 50%, $surface 75%);
  background-size: 200% 100%;
  border: 1px solid $border;
  animation: shimmer 1.4s infinite;

  &.tall {
    height: 280px;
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
  padding: 52px 24px;
  border-radius: 12px;
  background: $surface;
  border: 1px dashed $border;

  p {
    margin: 0 0 16px;
    color: $muted;
    font-size: 13.5px;
  }

  .reset-btn {
    padding: 8px 20px;
    border-radius: 6px;
    border: 1px solid rgba($gold, 0.45);
    background: transparent;
    color: $gold;
    font-size: 12.5px;
    cursor: pointer;

    &:hover {
      background: $gold;
      color: $on-primary;
    }
  }
}

// === Minimal Salon Footer ===
.portal-footer {
  position: relative;
  z-index: 1;
  background: $canvas;
}

.footer-inner {
  max-width: 1280px;
  margin: 0 auto;
  padding: 48px 32px 32px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 24px;
}

.footer-brand {
  max-width: 460px;

  .brand-row {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 10px;

    img {
      width: 26px;
      height: 26px;
    }

    strong {
      display: block;
      font-family: $serif;
      font-size: 16px;
      color: $ivory;
    }

    .footer-edition {
      display: block;
      font-family: $mono;
      font-size: 10px;
      letter-spacing: 0.14em;
      color: $dim;
    }
  }

  p {
    margin: 0;
    font-family: $serif;
    font-style: italic;
    font-size: 13px;
    line-height: 1.7;
    color: $dim;
  }
}

.footer-links {
  display: flex;
  flex-wrap: wrap;
  gap: 28px;

  a {
    font-family: $mono;
    font-size: 12px;
    color: $dim;
    transition: color 0.2s ease;

    &:hover {
      color: $gold;
    }
  }
}

.footer-bottom {
  max-width: 1280px;
  margin: 0 auto;
  padding: 18px 32px 32px;
  border-top: 1px solid $border;
  font-family: $mono;
  font-size: 11px;
  color: $dim;
  text-align: center;
}

// === Bespoke Modals (Synced to Nocturne Salon v2) ===
.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 200;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(8, 7, 6, 0.84);
  backdrop-filter: blur(12px);
}

.modal-panel {
  position: relative;
  width: 100%;
  max-width: 560px;
  max-height: 90vh;
  overflow-y: auto;
  padding: 28px;
  border-radius: 14px;
  background: $surface;
  border: 1px solid rgba($gold, 0.3);
  box-shadow: 0 32px 84px rgba(0, 0, 0, 0.8);

  &.wide {
    max-width: 600px;
  }
}

.modal-close {
  position: absolute;
  top: 14px;
  right: 14px;
  width: 34px;
  height: 34px;
  border-radius: 8px;
  border: 1px solid $border;
  background: $elevated;
  color: $muted;
  font-size: 20px;
  line-height: 1;
  cursor: pointer;

  &:hover {
    border-color: rgba($gold, 0.55);
    color: $ivory;
  }
}

.letter-sheet {
  padding: 8px;
  border-radius: 12px;
  background: #0c0b0a;
  border: 1px solid rgba($gold, 0.25);
  margin: 8px 0 18px;
}

.sheet-inner-border {
  padding: 24px 26px;
  border-radius: 8px;
  border: 1px solid $border;

  .sheet-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-bottom: 12px;
    margin-bottom: 18px;
    border-bottom: 1px solid $border;

    .sheet-to {
      font-family: $mono;
      font-size: 11.5px;
      letter-spacing: 0.14em;
      font-weight: 600;
      color: $gold;
    }

    .sheet-style {
      font-family: $mono;
      font-size: 10.5px;
      padding: 2px 9px;
      border-radius: 4px;
      background: $elevated;
      border: 1px solid $border;
      color: $muted;
    }
  }

  .sheet-content {
    font-family: $serif;
    font-style: italic;
    font-size: 19px;
    line-height: 2;
    color: $ivory;
    margin: 0 0 22px;
    white-space: pre-wrap;
    border-left: 2px solid rgba($gold, 0.45);
    padding-left: 16px;
  }

  .sheet-sign {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 13px;
    color: $muted;

    small {
      font-family: $mono;
      color: $dim;
    }
  }
}

.cocktail-modal-hero {
  display: flex;
  gap: 20px;
  align-items: center;
  margin-bottom: 18px;
  padding-right: 28px;

  .cocktail-poster-trigger {
    position: relative;
    padding: 0;
    border: 1px solid rgba($gold, 0.38);
    border-radius: 10px;
    background: #0c0b0a;
    width: 176px;
    aspect-ratio: 3 / 4;
    flex-shrink: 0;
    overflow: hidden;
    cursor: zoom-in;
    box-shadow: 0 18px 44px rgba(0, 0, 0, 0.62);
    transition: border-color 0.22s ease, transform 0.22s ease;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .poster-zoom-badge {
      position: absolute;
      left: 8px;
      right: 8px;
      bottom: 8px;
      padding: 4px 8px;
      border-radius: 6px;
      background: rgba(12, 11, 10, 0.84);
      border: 1px solid rgba($gold, 0.34);
      color: $gold;
      font-family: $mono;
      font-size: 10px;
      letter-spacing: 0.08em;
      text-align: center;
      opacity: 0;
      transform: translateY(4px);
      transition: opacity 0.2s ease, transform 0.2s ease;
    }

    &:hover {
      border-color: $gold;
      transform: translateY(-2px);

      .poster-zoom-badge {
        opacity: 1;
        transform: translateY(0);
      }
    }
  }

  .cocktail-modal-art {
    width: 112px;
    height: 112px;
    border-radius: 10px;
    flex-shrink: 0;
    object-fit: cover;
    background: #0c0b0a;
    border: 1px solid rgba($gold, 0.25);
    display: flex;
    align-items: center;
    justify-content: center;

    .art-glass-svg {
      width: 76px;
      height: 76px;
    }
  }

  .modal-base-pill {
    display: inline-block;
    font-family: $mono;
    font-size: 10.5px;
    padding: 3px 9px;
    border-radius: 4px;
    background: rgba($gold, 0.12);
    border: 1px solid rgba($gold, 0.24);
    color: $gold;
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
    font-size: 12.5px;
    color: $dim;
  }
}

.modal-desc {
  margin: 0 0 18px;
  font-size: 14px;
  line-height: 1.85;
  color: $muted;
}

.recipe-box {
  padding: 18px 20px;
  border-radius: 10px;
  background: #0c0b0a;
  border: 1px solid $border;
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
      color: $gold;
    }

    span {
      font-family: $mono;
      font-size: 10px;
      letter-spacing: 0.16em;
      color: $dim;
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
      font-size: 13px;

      .ing-name {
        color: $ivory;
        white-space: nowrap;
      }

      .ing-dots {
        flex: 1;
        border-bottom: 1px dotted rgba($gold, 0.25);
        transform: translateY(-3px);
      }

      .ing-amount {
        font-family: $mono;
        font-variant-numeric: tabular-nums;
        color: $gold;
        white-space: nowrap;
      }
    }
  }

  .recipe-empty {
    margin: 0;
    font-size: 13px;
    color: $dim;
  }
}

.paired-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 14px 18px;
  margin: 14px 0 8px;
  border-radius: 10px;
  border: 1px solid rgba($gold, 0.26);
  background: $elevated;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    border-color: rgba($gold, 0.55);
  }

  .paired-eyebrow {
    display: block;
    font-family: $mono;
    font-size: 10px;
    letter-spacing: 0.14em;
    color: $gold;
    margin-bottom: 4px;
  }

  strong {
    font-family: $serif;
    font-size: 15.5px;
    color: $ivory;
  }

  small {
    color: $dim;
    font-size: 12px;
  }

  .paired-letter-copy {
    min-width: 0;

    p {
      margin: 0;
      font-family: $serif;
      font-style: italic;
      font-size: 13.5px;
      line-height: 1.65;
      color: $ivory;
    }
  }

  .paired-arrow {
    flex-shrink: 0;
    font-family: $mono;
    font-size: 11.5px;
    color: $gold;
    font-weight: 500;
  }
}

.modal-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;

  .modal-views {
    font-family: $mono;
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    color: $dim;
  }

  .modal-btns {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .modal-btn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 14px;
    border-radius: 6px;
    border: 1px solid $border;
    background: $elevated;
    color: $ivory;
    font-size: 12.5px;
    cursor: pointer;
    transition: all 0.2s ease;

    &:hover {
      border-color: rgba($gold, 0.52);
      color: $gold;
    }

    &.poster {
      border-color: $gold;
      background: $gold;
      color: $on-primary;
      font-weight: 600;

      &:hover:not(:disabled) {
        background: $gold-hover;
        color: $on-primary;
      }

      &:disabled {
        opacity: 0.55;
        cursor: wait;
      }
    }

    &.heart.liked,
    &.heart:hover {
      background: $rose;
      border-color: $rose;
      color: #fff;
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
@media (max-width: 1080px) {
  .hero-grid {
    grid-template-columns: 1fr;
    gap: 40px;
  }

  .cards-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .cocktails-grid,
  .skeleton-grid.two-col {
    grid-template-columns: 1fr;
  }

  .spirit-ledger-row {
    grid-template-columns: 1fr 1fr;
    gap: 14px;
  }
}

@media (max-width: 768px) {
  .nav-inner {
    padding: 0 18px;
  }

  .nav-links,
  .nav-compose-link,
  .nav-matcher-cta {
    display: none;
  }

  .mobile-menu-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .hero-section {
    padding: 28px 18px 48px;
  }

  .hero-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;

    .metric-item:nth-child(3) {
      border-left: none;
      padding-left: 0;
    }
  }

  .portal-section {
    padding: 48px 18px;
  }

  .cards-grid,
  .skeleton-grid {
    grid-template-columns: 1fr;
  }

  .love-card-item.featured-spread {
    grid-column: span 1;
    padding: 24px;
  }

  .cocktail-card {
    grid-template-columns: 1fr;
    gap: 16px;
  }

  .cocktail-spec-col {
    padding-right: 0;
    padding-bottom: 16px;
    border-right: none;
    border-bottom: 1px solid $border;
  }

  .spirit-ledger-row {
    grid-template-columns: 1fr;
    gap: 10px;
  }

  .section-tools,
  .section-search {
    width: 100%;
  }

  .cocktail-modal-hero {
    flex-direction: column;
    text-align: center;
    padding-right: 0;
  }
}

.poster-lightbox-backdrop {
  position: fixed;
  inset: 0;
  z-index: 280;
  background: rgba(6, 5, 5, 0.92);
  backdrop-filter: blur(16px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.poster-lightbox-shell {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  max-width: min(92vw, 620px);
}

.poster-lightbox-close {
  position: absolute;
  top: -14px;
  right: -14px;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1px solid rgba($gold, 0.45);
  background: $surface;
  color: $ivory;
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
  z-index: 2;

  &:hover {
    border-color: $gold;
    color: $gold;
  }
}

.poster-lightbox-img {
  max-height: 82vh;
  max-width: min(90vw, 580px);
  aspect-ratio: 3 / 4;
  object-fit: contain;
  border-radius: 12px;
  border: 1px solid rgba($gold, 0.42);
  box-shadow: 0 36px 96px rgba(0, 0, 0, 0.85);
  background: #0c0b0a;
}

.poster-lightbox-bar {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  border-radius: 10px;
  background: $surface;
  border: 1px solid $border;

  span {
    font-family: $mono;
    font-size: 11px;
    letter-spacing: 0.12em;
    color: $muted;
  }

  .poster-download-link {
    font-family: $mono;
    font-size: 11.5px;
    font-weight: 600;
    color: $gold;
    text-decoration: none;
    padding: 5px 12px;
    border-radius: 6px;
    border: 1px solid rgba($gold, 0.36);
    background: rgba($gold, 0.1);

    &:hover {
      background: $gold;
      color: $on-primary;
    }
  }
}

.galaxy-lazy-placeholder {
  height: 540px;
  border-radius: 16px;
  border: 1px solid $border;
  background: radial-gradient(circle at 50% 45%, #191512 0%, #0c0b0a 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  cursor: pointer;

  .lazy-compass {
    font-size: 28px;
    color: $gold;
    opacity: 0.8;
  }

  p {
    margin: 0;
    font-size: 13.5px;
    color: $muted;
  }
}
</style>
