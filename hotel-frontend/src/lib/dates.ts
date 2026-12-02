import { addDays, format } from 'date-fns';

/** Local calendar date `offset` days from today, as YYYY-MM-DD. */
export function dayIso(offset = 0) {
  return format(addDays(new Date(), offset), 'yyyy-MM-dd');
}
