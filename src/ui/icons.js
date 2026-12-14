const shapes = {
  food: '<path fill="#edb851" d="M5 22 17 4M10 15Q3 14 5 7Q11 10 10 15M13 11Q8 9 10 3Q15 6 13 11M16 8Q15 2 21 1Q22 7 16 8M14 12Q18 7 23 10Q19 15 14 12M11 16Q15 12 20 16Q15 20 11 16"/>',
  gold: '<circle cx="12" cy="12" r="10" fill="#edb851"/><circle cx="12" cy="12" r="7" stroke="#996024"/><path d="m12 7 3 5-3 5-3-5Z" fill="#fff1a4"/>',
  wood: '<path fill="#a8673c" d="m2 13 12-10q6-2 7 7L10 21Z"/><circle cx="7" cy="17" r="5" fill="#e0a96a"/><circle cx="7" cy="17" r="2" stroke="#93562e"/><path d="m11 13 8-7"/>',
  iron: '<path fill="#aab9bf" d="m2 17 3-8 12-5 5 5-2 7-11 5Z"/><path d="m5 9 7 3 10-3m-10 3-3 9"/>',
  realm:
    '<path d="M3 4Q12 6 12 2Q14 5 21 4V12Q20 18 12 22Q4 18 3 12Z"/><path fill="currentColor" d="m7 9 3 2 2-4 2 4 3-2-1 6H8Z"/>',
  map: '<path d="M2 5 9 2l6 3 7-3v17l-7 3-6-3-7 3Zm7-3v17m6-14v17"/>',
  menu: '<path d="M3 5h18M3 12h18M3 19h18"/>',
  home: '<path d="M4 20V5h3v3h3V5h4v3h3V5h3v15H4Zm6 0v-6h4v6"/>',
  pause: '<path stroke-width="4" d="M8 5v14m8-14v14"/>',
}
export const icon = (k) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">' +
  shapes[k] +
  '</svg>'
