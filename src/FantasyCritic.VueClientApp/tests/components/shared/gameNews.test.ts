import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { mount } from '@vue/test-utils';
import type { FantasyCriticUserViewModel, GameNewsViewModel, SingleGameNewsViewModel } from '@/api/clients';
import { useAuthStore } from '@/store/authStore';
import GameNews from '@/components/shared/gameNews.vue';

function games(prefix: string, count: number): SingleGameNewsViewModel[] {
  return Array.from({ length: count }, (_, i) => {
    const day = String(i + 1).padStart(2, '0');
    return {
      masterGame: { gameName: `${prefix} ${day}` },
      gameName: `${prefix} ${day}`,
      estimatedReleaseDate: `2026-06-${day}`,
      maximumReleaseDate: `2026-06-${day}`,
      releaseDate: `2026-06-${day}`,
      leaguePublisherSets: [{ leagueID: 'l', year: 2026, leagueName: 'League', publisherID: 'p', publisherName: 'Publisher', counterPick: false }]
    } as unknown as SingleGameNewsViewModel;
  });
}

const gameNews: GameNewsViewModel = { upcomingGames: games('Upcoming', 25), recentGames: games('Recent', 12) };

function gameInLeagues(gameName: string, leagues: { leagueName: string; counterPick: boolean }[]): SingleGameNewsViewModel {
  const leaguePublisherSets = leagues.map((x) => ({ ...x, leagueID: x.leagueName, year: 2026, publisherID: 'p', publisherName: 'Publisher' }));
  return { ...games(gameName, 1)[0], masterGame: { gameName }, gameName, leaguePublisherSets } as unknown as SingleGameNewsViewModel;
}

function mountNews(news: GameNewsViewModel = gameNews, mode: 'user' | 'league' = 'user') {
  return mount(GameNews, {
    props: { gameNews: news, mode },
    global: {
      stubs: {
        MasterGamePopover: { props: ['masterGame'], template: '<span>{{ masterGame.gameName }}</span>' },
        RouterLink: { template: '<a><slot /></a>' }
      }
    }
  });
}

function cellTexts(wrapper: ReturnType<typeof mountNews>) {
  return wrapper.findAll('tbody tr').map((row) => {
    const cells = row.findAll('td');
    const badge = cells[0].find('.badge');
    return { name: cells[0].find('.game-name-cell > span').text(), badge: badge.exists() ? badge.find('.visually-hidden').text() : null, leagues: cells[2].findAll('li > a').map((link) => link.text()) };
  });
}

function firstGame(wrapper: ReturnType<typeof mountNews>) {
  return wrapper.find('tbody tr td').text();
}

describe('gameNews', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    useAuthStore().userInfo = { roles: ['PlusUser'] } as unknown as FantasyCriticUserViewModel;
  });

  it('names the section by its heading, which follows the toggle', async () => {
    const wrapper = mountNews();
    const heading = wrapper.find(`#${wrapper.find('section').attributes('aria-labelledby')}`);
    expect(heading.text()).toBe('My Upcoming Releases');

    await wrapper.find('#recentReleasesToggle').trigger('change');
    expect(heading.text()).toBe('My Recent Releases');
  });

  it('goes back to the first page when switching between upcoming and recent', async () => {
    const wrapper = mountNews();
    await wrapper.findAll('button').find((button) => button.text() === '3')!.trigger('click');
    expect(firstGame(wrapper)).toBe('Upcoming 21');

    await wrapper.find('#recentReleasesToggle').trigger('change');
    expect(firstGame(wrapper)).toBe('Recent 12');
  });

  it('marks a counter pick beside the game name, and leaves an owned game unmarked', () => {
    const upcomingGames = [gameInLeagues('Bet Against', [{ leagueName: 'A', counterPick: true }]), gameInLeagues('Owned', [{ leagueName: 'A', counterPick: false }])];
    expect(cellTexts(mountNews({ upcomingGames, recentGames: [] }))).toEqual([
      { name: 'Bet Against', badge: 'Counter Pick', leagues: ['A'] },
      { name: 'Owned', badge: null, leagues: ['A'] }
    ]);
  });

  it('gives a game owned in some leagues and counter picked in others a row for each', () => {
    const leagues = [
      { leagueName: 'C', counterPick: false },
      { leagueName: 'B', counterPick: true },
      { leagueName: 'A', counterPick: false }
    ];
    expect(cellTexts(mountNews({ upcomingGames: [gameInLeagues('Both', leagues)], recentGames: [] }))).toEqual([
      { name: 'Both', badge: null, leagues: ['A', 'C'] },
      { name: 'Both', badge: 'Counter Pick', leagues: ['B'] }
    ]);
  });

  it("sorts by the first league's name in both directions", async () => {
    const upcomingGames = [
      gameInLeagues('In B', [{ leagueName: 'b', counterPick: false }]),
      gameInLeagues('In C', [{ leagueName: 'C', counterPick: false }]),
      gameInLeagues('In D and A', [
        { leagueName: 'D', counterPick: false },
        { leagueName: 'A', counterPick: false }
      ])
    ];
    const wrapper = mountNews({ upcomingGames, recentGames: [] });
    const names = () => cellTexts(wrapper).map((x) => x.name);

    await wrapper.findAll('th')[2].trigger('click');
    expect(names()).toEqual(['In D and A', 'In B', 'In C']);

    await wrapper.findAll('th')[2].trigger('click');
    expect(names()).toEqual(['In C', 'In B', 'In D and A']);
  });

  it("sorts a league's games by publisher", async () => {
    const upcomingGames = ['Zed', 'Abe', 'Moe'].map((publisherName) => {
      const game = gameInLeagues(`${publisherName}'s Game`, [{ leagueName: 'A', counterPick: false }]);
      return { ...game, leaguePublisherSets: [{ ...game.leaguePublisherSets[0], publisherName }] } as SingleGameNewsViewModel;
    });
    const wrapper = mountNews({ upcomingGames, recentGames: [] }, 'league');

    await wrapper.findAll('th')[2].trigger('click');
    expect(cellTexts(wrapper).map((x) => x.name)).toEqual(["Abe's Game", "Moe's Game", "Zed's Game"]);
  });

  it('counts the split rows when paging', () => {
    const both = gameInLeagues('Both', [
      { leagueName: 'A', counterPick: false },
      { leagueName: 'B', counterPick: true }
    ]);
    const wrapper = mountNews({ upcomingGames: [...games('Upcoming', 9), both], recentGames: [] });
    expect(wrapper.findAll('tbody tr')).toHaveLength(10);
    expect(wrapper.findAll('button').some((button) => button.text() === '2')).toBe(true);
  });

  it("doesn't split or mark games on a league's page", () => {
    const upcomingGames = [gameInLeagues('Bet Against', [{ leagueName: 'A', counterPick: true }])];
    expect(cellTexts(mountNews({ upcomingGames, recentGames: [] }, 'league'))).toEqual([{ name: 'Bet Against', badge: null, leagues: [] }]);
  });
});
