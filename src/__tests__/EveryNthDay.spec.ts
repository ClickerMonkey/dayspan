import { Day } from '../Day';
import { Month } from '../Month';
import { Schedule } from '../Schedule';

// tslint:disable: no-magic-numbers

// Every nth day across a year boundary uses daysSinceEpoch, which counts from the start day (issue #26).
describe('every nth day', () =>
{
  const days = (s: Schedule<any>, from: Day, max: number) =>
    s.forecast(from, false, max, 0, true).array().slice(0, max).map(([span]) => span.start.format('YYYY-MM-DD'));

  it('keeps its rhythm over the new year', () =>
  {
    const s = new Schedule({
      daysSinceEpoch: { every: 2 },
      start: Day.build(2019, Month.DECEMBER, 21),
    });

    expect(days(s, Day.build(2019, Month.DECEMBER, 21), 8)).toEqual([
      '2019-12-21', '2019-12-23', '2019-12-25', '2019-12-27',
      '2019-12-29', '2019-12-31', '2020-01-02', '2020-01-04',
    ]);
  });
});
