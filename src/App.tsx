/**
 * Application router definition.
 * Declares application routes and wraps them with the shared AppLayout shell.
 */
import type { ComponentType } from 'react';
import { createBrowserRouter, redirect, RouterProvider, type NonIndexRouteObject, type Params } from 'react-router-dom';
import i18n from './i18n';
import AppLayout from './components/layout/AppLayout';
import LoadingLine from './components/layout/LoadingLine';
import HomePage from './pages/HomePage';
import UnitsPage from './pages/UnitsPage';
import UnitFullPage from './pages/UnitFullPage';
import UnitComparePage from './pages/UnitComparePage';
import WeaponFullPage from './pages/WeaponFullPage';
import CampaignPage from './pages/CampaignPage';
import { preloadArticle, preloadChapter } from './utils/content';
import { DisplaySettingsProvider } from './hooks/useDisplaySettings';

/** Page loaded the first time it is opened. The router waits for it, so the previous page stays meanwhile. */
const page = (load: () => Promise<{ default: ComponentType }>): NonIndexRouteObject => ({
  lazy: async () => ({ Component: (await load()).default }),
  hydrateFallbackElement: <LoadingLine />,
});

/** The texts of a page are also waited for. If they fail, the page shows the error. */
const withTexts = (preload: (params: Params, language: string) => Promise<void>): NonIndexRouteObject => ({
  loader: ({ params }) => preload(params, i18n.resolvedLanguage ?? 'en').then(() => null, () => null),
});

// These load Asciidoctor, by far the largest dependency.
const rulesPage = {
  ...page(() => import('./pages/RulesChapterPage')),
  ...withTexts(({ chapterId, subchapterId }, language) =>
    preloadChapter([chapterId, subchapterId].filter(Boolean).join('/'), language)),
};
const wikiTexts = withTexts(({ articleId }, language) => preloadArticle(articleId, language));

const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'rules', loader: () => redirect('/rules/introduction') },
      { path: 'rules/:chapterId', ...rulesPage },
      { path: 'rules/:chapterId/:subchapterId', ...rulesPage },
      { path: 'units', element: <UnitsPage /> },
      { path: 'units/:unitId/compare/:compareUnitId', element: <UnitComparePage /> },
      { path: 'units/:unitId', element: <UnitFullPage /> },
      { path: 'weapons/:weaponId', element: <WeaponFullPage /> },
      { path: 'army-builder', ...page(() => import('./pages/ArmyBuilderPage')) },
      { path: 'companies', ...page(() => import('./pages/CompaniesPage')) },
      { path: 'companies/:companyId', ...page(() => import('./pages/CompanyDetailPage')) },
      { path: 'company-editor', loader: () => redirect('/companies') },
      { path: 'balance', ...page(() => import('./pages/BalancePage')) },
      { path: 'maps', ...page(() => import('./pages/MapsPage')) },
      { path: 'maps/:mapId', ...page(() => import('./pages/MapPage')) },
      { path: 'battles', ...page(() => import('./pages/BattlesPage')) },
      { path: 'battles/:battleId', ...page(() => import('./pages/BattlePage')) },
      { path: 'campaign', element: <CampaignPage /> },
      { path: 'wiki', ...page(() => import('./pages/WikiPage')), ...wikiTexts },
      { path: 'wiki/:articleId', ...page(() => import('./pages/WikiArticlePage')), ...wikiTexts },
    ],
  },
  // Outside the layout: a printed list has no navigation.
  { path: '/army-builder/print/:armyId', ...page(() => import('./pages/ArmyPrintPage')) },
]);

export default function App() {
  return (
    <DisplaySettingsProvider>
      <RouterProvider router={router} />
    </DisplaySettingsProvider>
  );
}
