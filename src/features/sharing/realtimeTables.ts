// Tabelle → betroffene Abfragen (Teil-Schlüssel genügen, React Query invalidiert alle passenden)
export const TABLES: Record<string, string[][]> = {
  tasks: [['tasks'], ['trash'], ['activity']],
  subtasks: [['tasks']],
  lists: [['lists']],
  list_members: [['members'], ['lists'], ['tasks']],
  list_invites: [['invites']],
  comments: [['comments'], ['activity']],
  activity_log: [['activity']],
  notifications: [['notifications']],
  // persönliche Daten: Vorlagen/Standardaufgaben, gespeicherte Filter, Einstellungen (Produktivzeit, Standardliste …)
  templates: [['templates']],
  saved_filters: [['saved-filters']],
  profiles: [['profile']],
};
