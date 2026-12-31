<template>
  <header ref="header">
    <b-navbar toggleable="md" variant="dark" class="main-nav">
      <b-navbar-brand :to="{ name: 'welcome' }">
        <img class="logo" :src="isPlusUser ? '/images/horizontal-logo-plus.svg' : '/images/horizontal-logo.svg'" alt="Fantasy Critic" />
      </b-navbar-brand>

      <b-navbar-toggle target="nav-collapse"></b-navbar-toggle>

      <b-collapse id="nav-collapse" is-nav>
        <b-navbar-nav class="site-links">
          <!-- In the bar for new visitors. Someone logged in finds it in the About menu, except on a phone. -->
          <b-nav-item :class="{ 'd-md-none': howToPlayIsInMenu }" :to="{ name: 'howtoplay' }">
            <font-awesome-icon class="topnav-icon" icon="book-open" size="lg" fixed-width />
            <span class="full-nav">How to Play</span>
          </b-nav-item>

          <b-nav-item :to="{ name: 'criticsRoyale' }">
            <img class="royale-icon topnav-icon" src="@/assets/critics-royale-top-nav.svg" alt="" />
            <span class="full-nav">Royale</span>
          </b-nav-item>

          <b-nav-item :to="{ name: 'games' }">
            <font-awesome-icon class="topnav-icon" icon="gamepad" size="lg" fixed-width />
            <span class="full-nav">Games</span>
          </b-nav-item>

          <!-- From md up, the pages about the site are in a menu. The phone's list has room for them as they are. -->
          <b-nav-item-dropdown class="d-none d-md-block" :toggle-class="{ 'nav-current': aboutPageIsCurrent }">
            <template #button-content>
              <font-awesome-icon class="topnav-icon" icon="info-circle" size="lg" fixed-width />
              <span class="full-nav">About</span>
            </template>
            <b-dropdown-item v-for="page in aboutMenuPages" :key="page.route" :to="{ name: page.route }">
              <font-awesome-icon class="menu-icon" :icon="page.icon" fixed-width />
              {{ page.text }}
            </b-dropdown-item>
          </b-nav-item-dropdown>
          <b-nav-item v-for="page in aboutPages" :key="page.route" class="d-md-none" :to="{ name: page.route }">
            <font-awesome-icon class="topnav-icon" :icon="page.icon" size="lg" fixed-width />
            <span class="full-nav">{{ page.text }}</span>
          </b-nav-item>

          <b-nav-item href="https://store.fantasycritic.games" target="_blank">
            <font-awesome-icon class="topnav-icon" icon="cart-shopping" size="lg" fixed-width />
            <span class="full-nav">Store</span>
          </b-nav-item>

          <b-nav-item :to="{ name: 'fantasyCriticPlus' }">
            <img class="fc-plus-icon topnav-icon" src="@/assets/plus.svg" alt="" />
            <span class="full-nav">Plus</span>
          </b-nav-item>
        </b-navbar-nav>

        <b-navbar-nav v-if="userInfoLoaded" class="ms-auto user-dropdown">
          <b-nav-item href="https://patreon.com/fantasycritic" target="_blank">
            <font-awesome-icon :icon="['fab', 'patreon']" size="lg" class="patreon-icon" fixed-width />
            <span class="brand-text">Patreon</span>
          </b-nav-item>
          <b-nav-item href="https://discord.gg/dNa7DD3" target="_blank">
            <font-awesome-icon :icon="['fab', 'discord']" size="lg" class="discord-icon" fixed-width />
            <span class="brand-text">Discord</span>
          </b-nav-item>

          <b-nav-item-dropdown v-if="isAuth && userInfo" placement="bottom-end">
            <template #button-content>
              <span class="user-text">{{ userInfo.displayName }}</span>
            </template>
            <b-dropdown-item href="/Account/Manage">Manage Account</b-dropdown-item>
            <b-dropdown-item href="/Account/Logout">Log Off</b-dropdown-item>
          </b-nav-item-dropdown>
          <template v-else>
            <li class="d-flex mb-2 mb-md-0 me-md-2">
              <b-button variant="info" href="/Account/Login" class="flex-grow-1">
                <span>Log In</span>
                <font-awesome-icon class="topnav-button-icon ms-1" icon="sign-in-alt" />
              </b-button>
            </li>
            <li class="d-flex">
              <b-button variant="primary" href="/Account/Register" class="flex-grow-1">
                <span>Sign Up</span>
                <font-awesome-icon class="topnav-button-icon ms-1" icon="user-plus" />
              </b-button>
            </li>
          </template>
        </b-navbar-nav>
      </b-collapse>
    </b-navbar>
  </header>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import { mapState } from 'pinia';

import { useAuthStore } from '@/store/authStore';

const howToPlayPage = { route: 'howtoplay', text: 'How to Play', icon: 'book-open' } as const;
const aboutPages = [
  { route: 'about', text: 'About', icon: 'info-circle' },
  { route: 'faq', text: 'FAQ', icon: 'question-circle' },
  { route: 'contact', text: 'Contact', icon: 'envelope' },
  { route: 'community', text: 'Community', icon: 'users' },
  { route: 'discordBot', text: 'Discord Bot', icon: ['fab', 'discord'] }
] as const;

export default defineComponent({
  setup() {
    // What watches the nav's height. Not reactive: nothing renders from it.
    const watchers: { headerResize: ResizeObserver | null } = { headerResize: null };
    return { aboutPages, watchers };
  },
  computed: {
    ...mapState(useAuthStore, ['isPlusUser', 'userInfoLoaded', 'isAuth', 'userInfo']),
    // Also until the user has loaded, so that the links don't move under someone logged in.
    howToPlayIsInMenu(): boolean {
      return this.isAuth || !this.userInfoLoaded;
    },
    aboutMenuPages() {
      return this.howToPlayIsInMenu ? [howToPlayPage, ...aboutPages] : aboutPages;
    },
    aboutPageIsCurrent(): boolean {
      return this.aboutMenuPages.some((page) => page.route === this.$route.name);
    }
  },
  // From lg up the nav stays at the window's top. Its height, as --top-nav-height on the page, is how far what else
  // sticks to the top, and what a link scrolls to, stays below it.
  mounted() {
    this.watchers.headerResize = new ResizeObserver((entries) => {
      document.documentElement.style.setProperty('--top-nav-height', `${entries[0].borderBoxSize[0].blockSize}px`);
    });
    this.watchers.headerResize.observe(this.$refs.header as HTMLElement);
  },
  beforeUnmount() {
    this.watchers.headerResize?.disconnect();
  }
});
</script>

<style scoped>
/* Stays at the window's top where the sidebar sits beside the page, so the page scrolls under it. On smaller screens
   it scrolls away, leaving the room to the page. Bootstrap's sticky-top layer: over the page and its dropdowns' menus,
   under the sheet, modals, popovers, tooltips and toasts. */
@media (min-width: 992px) {
  header {
    position: sticky;
    top: 0;
    z-index: 1020;
  }
}

.main-nav {
  padding-top: 0;
  padding-bottom: 0;
}

.main-nav :deep(.container-fluid) {
  padding-left: 1rem;
  padding-right: 1rem;
}

.navbar-brand {
  margin-right: 3px;
}

.logo {
  height: 47px;
}

.topnav-icon,
.full-nav,
.brand-text,
.user-text {
  color: var(--bs-primary);
}

.royale-icon {
  height: 27px;
  padding-bottom: 3px;
  margin-right: 1px;
}

.fc-plus-icon {
  height: 27px;
  padding-bottom: 3px;
  margin-right: 5px;
}

.main-nav :deep(.nav-link:not(.dropdown-toggle)) {
  padding-left: 6px !important;
  padding-right: 6px !important;
}

@media only screen and (max-width: 767.98px) {
  .user-dropdown {
    padding-bottom: 10px;
  }
}

/* Only the emblem, the logo's first 46px. */
@media only screen and (min-width: 768px) and (max-width: 1200px) {
  .logo {
    width: 46px;
    object-fit: cover;
    object-position: left;
  }
}

@media only screen and (max-width: 1500px) {
  .topnav-button-icon {
    display: none;
  }
}

/* From md up, each of the site's links is a tile: its icon over a small word. The icon alone has the colour, so the two
   don't compete. */
@media only screen and (min-width: 768px) {
  .site-links {
    flex-wrap: nowrap;
    margin-left: 4px;
  }

  .site-links :deep(.nav-link) {
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    gap: 4px;
    min-width: 54px;
    height: 50px;
    border-radius: 8px;
  }

  .site-links :deep(.nav-link:hover),
  .site-links :deep(.nav-link.show) {
    background-color: rgba(255, 255, 255, 0.08);
  }

  .site-links :deep(.nav-link[aria-current]),
  .site-links :deep(.nav-link.nav-current) {
    background-color: rgba(var(--bs-primary-rgb), 0.16);
  }

  .site-links .full-nav,
  .user-text {
    color: var(--bs-body-color);
  }

  .site-links .full-nav {
    font-size: 0.8125rem;
    font-weight: 500;
    line-height: 14px;
    white-space: nowrap;
  }

  /* The icons come from different places, so each is given the same height. */
  .site-links .topnav-icon {
    width: 28px;
    height: 22px;
    margin: 0;
    padding: 0;
    object-fit: contain;
  }

  /* The purple is too dark on the bar for a small icon. */
  .fc-plus-icon {
    filter: brightness(1.4);
  }

  /* The menu's arrow, beside the icon so the word stays centred under it. */
  .site-links :deep(.dropdown-toggle::after) {
    position: absolute;
    top: 15px;
    right: 6px;
    margin: 0;
    color: var(--bs-secondary-color);
  }

  .menu-icon {
    margin-right: 0.5rem;
    color: var(--bs-primary);
  }

  /* A long name can't push the links onto a second line. */
  .user-text {
    display: inline-block;
    max-width: 10rem;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    vertical-align: bottom;
  }
}

@media only screen and (min-width: 992px) {
  .site-links {
    gap: 4px;
    margin-left: 8px;
  }

  .site-links :deep(.nav-link) {
    min-width: 66px;
  }
}

@media only screen and (min-width: 1201px) {
  .site-links {
    gap: 10px;
    margin-left: 16px;
  }
}

@media only screen and (min-width: 768px) {
  .brand-text {
    position: absolute !important;
    width: 1px !important;
    height: 1px !important;
    padding: 0 !important;
    margin: -1px !important;
    overflow: hidden !important;
    clip: rect(0, 0, 0, 0) !important;
    white-space: nowrap !important;
    border: 0 !important;
  }
}
</style>
