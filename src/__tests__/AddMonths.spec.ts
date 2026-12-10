import { Day } from '../Day';

// tslint:disable: no-magic-numbers

// Adding months, quarters or years clamps to the last day of the target month, in the target year (issue #61).
describe('Day.add month/quarter/year', () =>
{
  const f = (d: Day) => d.format('YYYY-MM-DD');

  it('clamps to Feb 29 in a leap year', () =>
  {
    expect(f(Day.build(2024, 0, 31).add('month', 1))).toBe('2024-02-29');
    expect(f(Day.build(2024, 1, 29).add('year', 4))).toBe('2028-02-29');
    expect(f(Day.build(2023, 10, 30).add('quarter', 1))).toBe('2024-02-29');
  });

  it('clamps to Feb 28 in a common year', () =>
  {
    expect(f(Day.build(1995, 2, 31).add('month', -25))).toBe('1993-02-28');
    expect(f(Day.build(2024, 1, 29).add('year', 1))).toBe('2025-02-28');
    expect(f(Day.build(2023, 0, 31).add('month', 1))).toBe('2023-02-28');
  });

  it('clamps other short months and keeps days that fit', () =>
  {
    expect(f(Day.build(2026, 0, 31).add('month', 3))).toBe('2026-04-30');
    expect(f(Day.build(2026, 11, 31).add('month', 2))).toBe('2027-02-28');
    expect(f(Day.build(2026, 4, 15).add('month', -7))).toBe('2025-10-15');
  });
});
