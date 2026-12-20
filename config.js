export const CENTER = [9.9934375, 76.3580625];

// Real-world position of each block's centre. Hall/lab markers are laid out
// around these points, so correcting one point moves the whole block.
// The admin can also set them from the map ("Set block positions"), which
// overrides these defaults in that browser.
export const DEFAULT_ANCHORS = {
  'Main Building': [9.993280, 76.358377],
  'KE Block': [9.992240, 76.358998],
  'PG Block': [9.992484024563884, 76.3585293410866]

// Centre of each block in the old campus-plan pixel layout; used to keep the
// hall/lab arrangement while moving the block to its anchor.
export const PLAN_ORIGIN = {
    'Main Building': [249.75, 568.75],
    'KE Block': [138.4, 189.4],
    'PG Block': [265.5, 233],
  };

  export const MAIN_HALL_CORNERS = [
    [174, 490],
    [324, 490],
    [166, 645],
    [335, 650],
  ];

  export const KE_HALLS = [
    [1, 112, 145],
    [2, 132, 160],
    [3, 151, 175],
    [4, 171, 190],
  ];

  export const KE_LABS = [
    [1, 104, 190],
    [2, 125, 205],
    [3, 146, 218],
    [4, 166, 232],
  ];

  export const LANDMARKS = [
    ['PG Centre', 'PG Block', '', 247, 262, 'PG Centre'],
    ['Exam Centre', 'PG Block', '', 284, 204, 'Exam Centre'],
    ['Canteen', 'Canteen', '', 433, 374, ''],
    ['Chavara Hall', 'Chavara Hall', '', 526, 365, ''],
    ['Campus Pond', 'Pond & Auditorium', '', 247, 794, 'Campus pond'],
    [
      'Open Auditorium',
      'Pond & Auditorium',
      '',
      344,
      790,
      'Outdoor event area beside the pond; marker is indicative',
    ],
  ];

  export function venueCoords(venue) {
    if (venue === 'Main Building') return [174, 490];
if (venue === 'KE Block') return [145, 175];
if (venue === 'PG Block') return [265, 233];
if (
  venue === 'Open Auditorium' ||
  venue === 'Near the pond' ||
  venue === 'Pond & Auditorium'
) {
  return [344, 790];
}
return [433, 374];
}

export function normalizeVenueBuilding(venue) {
  return venue === 'Open Auditorium' || venue === 'Near the pond'
    ? 'Pond & Auditorium'
    : venue;
}