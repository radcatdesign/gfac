/**
 * The class schedule: a weekly timetable plus dated notes (closures, holidays).
 * The values here are the built-in defaults, taken from the club's December 2026 calendar. Whatever is saved
 * in the admin panel under Schedule replaces them.
 */
export type ClassRow = { day: number; start_time: string; duration: number; name: string; instructor: string | null; room: string | null };
export type DayNote = { date: string; note: string; closed: boolean };
export type Level = 'Gentle' | 'Moderate' | 'Strength' | 'Intense' | 'Mind & Body';

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const c = (day: number, start_time: string, name: string, instructor: string | null = null, duration = 60): ClassRow => ({ day, start_time, duration, name, instructor, room: null });

export const DEFAULT_WEEK: ClassRow[] = [
  c(0, '09:00', 'Circuit', 'Suri'), c(0, '12:00', 'SilverSneakers®', 'Yasha'), c(0, '13:10', 'Line Dancing', 'Brenda'), c(0, '14:15', 'Chair Yoga', 'Louise'), c(0, '16:50', 'Yoga', 'Yasha'), c(0, '18:00', 'Full Body Blast', 'Jamie'),
  c(1, '09:00', 'Jump Zumba'), c(1, '10:15', 'Cardio Dance', 'Kathy'), c(1, '13:10', 'Line Dancing', 'Brenda'), c(1, '14:15', 'SilverSneakers® Classic', 'Louise'), c(1, '18:00', 'Glutes & Abs', 'China'),
  c(2, '09:00', 'Jump/Step'), c(2, '12:00', 'SilverSneakers®', 'Yasha'), c(2, '13:10', 'Line Dancing', 'Brenda'), c(2, '14:15', 'Chair Yoga', 'Louise'), c(2, '15:15', 'Tai Chi'), c(2, '18:00', 'Zumba', 'Suri'),
  c(3, '09:00', 'Jump Strong'), c(3, '10:15', 'Cardio Dance', 'Kathy'), c(3, '11:20', 'Yoga'), c(3, '14:15', 'SilverSneakers® Classic', 'Louise'), c(3, '18:00', 'Full Body Blast', 'Jamie'),
  c(4, '09:00', 'Circuit Fit'), c(4, '12:00', 'SilverSneakers®', 'Yasha'), c(4, '13:10', 'Line Dancing', 'Brenda'), c(4, '14:15', 'Chair Yoga', 'Louise'),
  c(5, '11:00', 'Full Body Workout', 'Jamie'),
];

export const DEFAULT_NOTES: DayNote[] = [{ date: '2026-12-25', note: 'Merry Christmas! No classes today.', closed: true }];

/**
 * The club's class guide: every class it describes, with its own intensity labels and wording.
 * A class on the schedule picks up its label from the first entry whose pattern matches its name.
 * A class with no match simply shows no label.
 */
export const CLASS_TYPES: { match: RegExp; name: string; level: Level; body: string }[] = [
  { match: /cardio.?\/?.?dance/i, name: 'Cardio Dance', level: 'Moderate', body: 'Get your heart pumping with easy-to-follow dance moves set to upbeat music. No experience needed!' },
  { match: /chair yoga/i, name: 'Chair Yoga', level: 'Gentle', body: 'All the benefits of yoga with the support of a chair. Build strength and flexibility at any level.' },
  { match: /silver ?sneakers|^ss /i, name: 'SilverSneakers®', level: 'Gentle', body: 'A fun, social workout to increase strength, balance, and coordination at your own pace.' },
  { match: /every\s?body fit/i, name: 'Everybody Fit', level: 'Moderate', body: '30 min cardio paired with range of motion and balance training. Built for every body.' },
  { match: /full body/i, name: 'Full Body', level: 'Strength', body: 'Head-to-toe strength and conditioning hitting every major muscle group. Zero shortcuts.' },
  { match: /hiit/i, name: 'HIIT', level: 'Intense', body: 'High-Intensity Interval Training. Short bursts of all-out effort. Max results, min time.' },
  { match: /hula/i, name: 'Hula Honeys', level: 'Moderate', body: 'Hula-inspired moves that tone your core and put a smile on your face. Grass skirt optional!' },
  { match: /line danc/i, name: 'Line Dancing', level: 'Moderate', body: 'Step, turn, and groove to fitness with classic and modern line dances. All levels.' },
  { match: /stretch/i, name: 'Stretch & Reset', level: 'Gentle', body: 'A calming way to start your week. Slow, intentional stretches that release tension, restore mobility, and quiet the mind.' },
  { match: /strong nation|zumba.{0,4}strong/i, name: 'Strong Nation', level: 'Intense', body: 'Music-driven high-intensity bodyweight training synced to the beat. Not for the faint of heart.' },
  { match: /tai chi/i, name: 'Tai Chi', level: 'Mind & Body', body: 'Gentle, meditative movements that improve balance, flexibility, and inner calm.' },
  { match: /upper|lower body/i, name: 'Upper / Lower', level: 'Strength', body: 'Targeted strength training that sculpts and tones, one half at a time.' },
  { match: /^yoga/i, name: 'Yoga', level: 'Mind & Body', body: 'Mindful movement and breathwork. Leave feeling longer, looser, and more centered.' },
  { match: /^zumba/i, name: 'Zumba®', level: 'Moderate', body: 'A Latin-inspired dance-fitness party that feels more like a celebration than a workout!' },
];

export const LEVELS: Level[] = ['Gentle', 'Moderate', 'Strength', 'Intense', 'Mind & Body'];
export const typeFor = (name: string) => CLASS_TYPES.find((t) => t.match.test(name.trim()));

export function clock(start: string, addMinutes = 0) {
  const [h, m] = start.split(':').map(Number);
  const total = h * 60 + m + addMinutes;
  const hh = Math.floor(total / 60) % 24;
  return `${((hh + 11) % 12) + 1}:${String(total % 60).padStart(2, '0')} ${hh < 12 ? 'AM' : 'PM'}`;
}
