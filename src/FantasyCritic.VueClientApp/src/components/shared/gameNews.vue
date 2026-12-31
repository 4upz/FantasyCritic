<template>
  <section :aria-labelledby="headingID">
    <div class="upcoming-header">
      <h2 :id="headingID">{{ heading }}</h2>
      <template v-if="isPlusUser">
        <label for="recentReleasesToggle" class="visually-hidden">Recent Releases</label>
        <toggleSwitch id="recentReleasesToggle" v-model="recentReleasesMode" class="toggle" :labels="{ checked: 'Recent', unchecked: 'Upcoming' }" :width="100" />
      </template>
    </div>
    <div v-if="gameNewsRows.length > 0">
      <b-table :id="tableID" v-model:sort-by="sortBy" :items="gameNewsRows" :fields="gameNewsFields" bordered striped responsive small :per-page="perPage" :current-page="currentPage" class="mb-0">
        <template #cell(gameName)="data">
          <span class="game-name-cell">
            <masterGamePopover :master-game="data.item.masterGame"></masterGamePopover>
            <span v-if="isCounterPickRow(data.item)" v-b-popover.hover.focus.top="counterPickText" class="badge tag-badge counter-pick-badge">
              <span aria-hidden="true">CPK</span>
              <span class="visually-hidden">{{ counterPickText.title }}</span>
            </span>
          </span>
        </template>
        <template #cell(maximumReleaseDate)="data">
          {{ getReleaseDate(data.item) }}
        </template>
        <template #cell(league)="data">
          <ul class="league-list" role="list">
            <li v-for="leaguePublisherSet in data.item.leaguePublisherSets" :key="leaguePublisherSet.leagueID">
              <router-link :to="{ name: 'league', params: { leagueid: leaguePublisherSet.leagueID, year: leaguePublisherSet.year } }" class="league-link">{{
                leaguePublisherSet.leagueName
              }}</router-link>
            </li>
          </ul>
        </template>
        <template #cell(publisher)="data">
          <span v-if="getPrimaryPublisherSet(data.item).counterPickPublisherID">
            <router-link :to="{ name: 'publisher', params: { publisherid: getPrimaryPublisherSet(data.item).publisherID } }">{{ getPrimaryPublisherSet(data.item).publisherName }}</router-link>
            - Counter Picked by:
            <router-link :to="{ name: 'publisher', params: { publisherid: getPrimaryPublisherSet(data.item).counterPickPublisherID! } }">
              {{ getPrimaryPublisherSet(data.item).counterPickPublisherName }}
            </router-link>
          </span>
          <span v-else>
            <router-link :to="{ name: 'publisher', params: { publisherid: getPrimaryPublisherSet(data.item).publisherID } }">{{ getPrimaryPublisherSet(data.item).publisherName }}</router-link>
          </span>
        </template>
      </b-table>
      <b-pagination v-model="currentPage" :total-rows="gameNewsRows.length" :per-page="perPage" :aria-controls="tableID" align="end" size="sm" class="my-0"></b-pagination>
    </div>
    <p v-else class="mb-0">No Games Found</p>
  </section>
</template>

<script lang="ts">
import { defineComponent, useId, type PropType } from 'vue';
import { mapState } from 'pinia';
import type { BTableSortBy, TableField } from 'bootstrap-vue-next';
import { DateTime } from 'luxon';

import type { GameNewsViewModel, SingleGameNewsPublisherViewModel, SingleGameNewsViewModel } from '@/api/clients';
import { defaultTableComparer } from '@/globalFunctions';
import { useAuthStore } from '@/store/authStore';
import type { PopoverContent } from '@/types/vueTypes';
import ToggleSwitch from '@/components/generic/toggleSwitch.vue';
import MasterGamePopover from '@/components/shared/masterGamePopover.vue';

interface GameNewsData {
  recentReleasesMode: boolean;
  sortBy: BTableSortBy[];
  currentPage: number;
  perPage: number;
}

export default defineComponent({
  setup() {
    const baseGameNewsFields: TableField<SingleGameNewsViewModel>[] = [
      { key: 'gameName', label: 'Name', sortable: true, thClass: 'bg-primary' },
      { key: 'maximumReleaseDate', label: 'Release Date', sortable: true, thClass: 'bg-primary' }
    ];
    const userGameNewsFields: TableField<SingleGameNewsViewModel>[] = [
      { key: 'league', label: 'League', sortable: true, thClass: ['bg-primary'], sortCompare: (a, b) => defaultTableComparer(a, b, 'leaguePublisherSets.0.leagueName') }
    ];
    const leagueGameNewsFields: TableField<SingleGameNewsViewModel>[] = [
      { key: 'publisher', label: 'Publisher', sortable: true, thClass: ['bg-primary'], sortCompare: (a, b) => defaultTableComparer(a, b, 'leaguePublisherSets.0.publisherName') }
    ];

    const counterPickText: PopoverContent = {
      title: 'Counter Pick',
      body: 'Counter picks are essentially bets against a game.'
    };

    const id = useId();
    return { counterPickText, baseGameNewsFields, userGameNewsFields, leagueGameNewsFields, headingID: `game-news-${id}`, tableID: `game-news-table-${id}` };
  },
  components: {
    MasterGamePopover,
    ToggleSwitch
  },
  props: {
    gameNews: { type: Object as PropType<GameNewsViewModel>, required: true },
    mode: { type: String as PropType<'user' | 'league'>, required: true }
  },
  data(): GameNewsData {
    return {
      recentReleasesMode: false,
      sortBy: [{ key: 'maximumReleaseDate', order: 'asc' }],
      currentPage: 1,
      perPage: 10
    };
  },
  computed: {
    ...mapState(useAuthStore, ['isPlusUser']),
    heading(): string {
      if (this.mode === 'league') {
        return this.recentReleasesMode ? 'Recent Releases' : 'Upcoming Releases';
      }
      return this.recentReleasesMode ? 'My Recent Releases' : 'My Upcoming Releases';
    },
    gameNewsFields(): TableField<SingleGameNewsViewModel>[] {
      if (this.mode === 'user') {
        return this.baseGameNewsFields.concat(this.userGameNewsFields);
      } else if (this.mode === 'league') {
        return this.baseGameNewsFields.concat(this.leagueGameNewsFields);
      }

      return this.baseGameNewsFields;
    },
    gameNewsItems(): SingleGameNewsViewModel[] {
      if (this.recentReleasesMode) {
        return this.gameNews.recentGames;
      }

      return this.gameNews.upcomingGames;
    },
    // A game can be owned in one league and counter picked in another. Those get a row each, so that the badge beside the
    // name is true of every league in its row.
    gameNewsRows(): SingleGameNewsViewModel[] {
      if (this.mode !== 'user') {
        return this.gameNewsItems;
      }

      return this.gameNewsItems.flatMap((game) => {
        const leaguePublisherSets = this.getSortedLeaguePublisherSets(game);
        const owned = leaguePublisherSets.filter((x) => !x.counterPick);
        const counterPicked = leaguePublisherSets.filter((x) => x.counterPick);
        return [owned, counterPicked].filter((sets) => sets.length > 0).map((sets) => ({ ...game, leaguePublisherSets: sets }));
      });
    }
  },
  watch: {
    recentReleasesMode: function () {
      this.sortBy = [{ key: 'maximumReleaseDate', order: this.recentReleasesMode ? 'desc' : 'asc' }];
      this.currentPage = 1;
    }
  },
  methods: {
    getSortedLeaguePublisherSets(game: SingleGameNewsViewModel): SingleGameNewsPublisherViewModel[] {
      return [...game.leaguePublisherSets].sort((a, b) => a.leagueName.toLowerCase().localeCompare(b.leagueName.toLowerCase()));
    },
    isCounterPickRow(game: SingleGameNewsViewModel): boolean {
      return this.mode === 'user' && this.getPrimaryPublisherSet(game).counterPick;
    },
    getPrimaryPublisherSet(game: SingleGameNewsViewModel): SingleGameNewsPublisherViewModel {
      return game.leaguePublisherSets[0];
    },
    getReleaseDate(game: SingleGameNewsViewModel): string {
      if (game.releaseDate) {
        return DateTime.fromISO(game.releaseDate).toFormat('yyyy-MM-dd');
      }
      return game.estimatedReleaseDate + ' (Estimated)';
    }
  }
});
</script>

<style scoped>
.upcoming-header {
  display: flex;
  justify-content: space-between;
}

.game-name-cell {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 0.5rem;
}

.counter-pick-badge {
  background-color: #aa1e1e;
}

.league-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.league-list li + li {
  margin-top: 0.25rem;
}

.league-link {
  display: inline-block;
  text-decoration: underline;
  text-underline-offset: 2px;
  overflow-wrap: anywhere;
}
</style>
