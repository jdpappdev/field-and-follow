import { useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { isDateKey } from '../../utils/dates';

export function usePlanner() {
  const { people, visits, territories } = useApp();

  return useMemo(() => {
    const contacts = new Map(people.map(person => [person.id, person]));
    const territoryNames = new Map(territories.map(territory => [territory.id, territory.name]));
    const records = visits.flatMap(visit => {
      const person = contacts.get(visit.personId);
      if (!person) return [];
      const territory = person.territoryId ? territoryNames.get(person.territoryId) : undefined;
      return [{ visit, person, territory }];
    });
    const followUps = records
      .flatMap(record => {
        const day = record.visit.nextFollowUpDate;
        return isDateKey(day) ? [{ ...record, day }] : [];
      })
      .sort((a, b) => a.day.localeCompare(b.day) || a.person.name.localeCompare(b.person.name));
    const recentVisits = records
      .filter(({ visit }) => isDateKey(visit.visitedAt.split('T')[0]))
      .sort((a, b) => b.visit.visitedAt.localeCompare(a.visit.visitedAt))
      .slice(0, 4);
    return { followUps, recentVisits };
  }, [people, visits, territories]);
}
