import { useLists } from '../../lib/api';
import type { Template } from '../../lib/types';
import { usePermissions } from '../sharing/usePermissions';

/** Freigabe-Infos zu Vorlagen: Name der gemeinsamen Liste und ob man die Vorlage ändern darf. */
export function useTemplateAccess() {
  const { data: lists = [] } = useLists();
  const perms = usePermissions();
  return {
    /** «👥 Haushalt» für gemeinsame Vorlagen, sonst null */
    sharedLabel: (t: Template): string | null => {
      if (!t.list_id) return null;
      const l = lists.find((x) => x.id === t.list_id);
      return l ? `👥 geteilt in «${l.name}»` : '👥 geteilt';
    },
    /** private Vorlagen immer; gemeinsame nur mit Schreibrecht in der Liste */
    canEdit: (t: Template): boolean => !t.list_id || perms.canEdit(t.list_id),
  };
}
