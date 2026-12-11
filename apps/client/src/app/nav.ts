// The app's sections, in menu order. Only finished sections are listed: there are no placeholder
// pages. The admin items (technical pages) are hidden until the admin mode is unlocked.
// Desktop: the sidebar lists NAV, grouped by SECTION_GROUPS. Phone: the bottom bar holds
// MOBILE_TABS, and "All sections" (/more) lists the other sections, grouped, so no section is in
// both places.
import type { Messages } from "../i18n";

export type IconName =
  | "home" | "search" | "book" | "cards" | "grammar" | "tests" | "spell" | "reading" | "calendar" | "user" | "settings" | "info" | "grid" | "shield" | "close"
  | "collapse" | "expand" | "flame" | "check";

export interface NavItem {
  to: string;
  label: (m: Messages) => string;
  /** One line under the name on the "All sections" screen. */
  description?: (m: Messages) => string;
  icon: IconName;
  /** Shown only while the admin mode is unlocked (src/stores/admin.ts). */
  admin?: boolean;
}

export const NAV: NavItem[] = [
  { to: "/", label: (m) => m.nav.home, icon: "home" },
  { to: "/dictionary", label: (m) => m.nav.dictionary, description: (m) => m.more.desc.dictionary, icon: "book" },
  { to: "/cards", label: (m) => m.nav.cards, description: (m) => m.more.desc.cards, icon: "cards" },
  { to: "/reading", label: (m) => m.nav.reading, description: (m) => m.more.desc.reading, icon: "reading" },
  { to: "/tests", label: (m) => m.nav.tests, description: (m) => m.more.desc.tests, icon: "tests" },
  { to: "/grammar", label: (m) => m.nav.grammar, description: (m) => m.more.desc.grammar, icon: "grammar" },
  { to: "/spell", label: (m) => m.nav.spell, description: (m) => m.more.desc.spell, icon: "spell" },
  { to: "/calendar", label: (m) => m.nav.calendar, description: (m) => m.more.desc.calendar, icon: "calendar" },
  { to: "/analyze", label: (m) => m.nav.analyze, description: (m) => m.more.desc.analyze, icon: "search" },
  { to: "/account", label: (m) => m.nav.account, description: (m) => m.more.desc.account, icon: "user" },
  { to: "/settings", label: (m) => m.nav.settings, description: (m) => m.more.desc.settings, icon: "settings" },
  { to: "/about", label: (m) => m.nav.about, description: (m) => m.more.desc.about, icon: "info" },
  { to: "/admin", label: (m) => m.nav.admin, description: (m) => m.more.desc.admin, icon: "shield", admin: true },
];

/** The menu for the current mode: admin items only while it is unlocked. */
export const visibleNav = (adminUnlocked: boolean): NavItem[] => NAV.filter((item) => adminUnlocked || !item.admin);

export interface Tab {
  to: string;
  label: (m: Messages) => string;
  icon: IconName;
}

/** The phone's bottom bar: Home, the dictionary, the two daily practices, and "All sections".
 *  The last tab is the current one on every page that has no tab of its own. */
export const MOBILE_TABS: Tab[] = [
  { to: "/", label: (m) => m.nav.home, icon: "home" },
  { to: "/dictionary", label: (m) => m.nav.dictionary, icon: "book" },
  { to: "/cards", label: (m) => m.nav.learn, icon: "cards" },
  { to: "/tests", label: (m) => m.nav.tests, icon: "tests" },
  { to: "/more", label: (m) => m.nav.sections, icon: "grid" },
];

/** Sections listed on "All sections": those without a tab of their own in the bottom bar. */
export const moreRoutes = (routes: string[]): string[] => routes.filter((to) => !MOBILE_TABS.some((tab) => tab.to === to));

/** Which bottom-bar tab a route belongs to. */
export const tabIndex = (path: string): number => {
  const i = MOBILE_TABS.findIndex((tab) => tab.to === path);
  return i >= 0 ? i : MOBILE_TABS.length - 1;
};

/** "All sections", grouped. Every section of NAV except Home is in exactly one group. */
export const SECTION_GROUPS: { title: (m: Messages) => string; routes: string[] }[] = [
  { title: (m) => m.more.groups.vocabulary, routes: ["/dictionary", "/cards"] },
  { title: (m) => m.more.groups.practice, routes: ["/reading", "/tests"] },
  { title: (m) => m.more.groups.knowledge, routes: ["/grammar", "/spell", "/analyze"] },
  { title: (m) => m.more.groups.personal, routes: ["/calendar", "/account"] },
  { title: (m) => m.more.groups.app, routes: ["/settings", "/about", "/admin"] },
];
