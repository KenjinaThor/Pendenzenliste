import { useCallback, useState } from 'react';
import { useMyProfile, useUpdateProfile } from '../../lib/api';
import { normalizeWorkHours, type WorkHours } from '../../lib/planner';
import { useAuth } from '../auth/AuthProvider';

// Produktive Zeit pro Wochentag. Sie liegt im Profil (Migration 9); fehlt die Spalte noch,
// speichert die App sie ersatzweise auf diesem Gerät.
const KEY = 'pref.workHours';

function readLocal(): WorkHours {
  try {
    return normalizeWorkHours(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return {};
  }
}

export function useWorkHours() {
  const { session } = useAuth();
  const userId = session?.user.id;
  const { data: profile } = useMyProfile(userId);
  const update = useUpdateProfile(userId);
  const [, bump] = useState(0);

  const hours =
    profile?.work_hours !== undefined && profile.work_hours !== null
      ? normalizeWorkHours(profile.work_hours)
      : readLocal();

  const save = useCallback(
    (next: WorkHours) => {
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* ignorieren */
      }
      bump((n) => n + 1);
      update.mutate({ work_hours: next });
    },
    [update],
  );

  return { hours, save };
}
