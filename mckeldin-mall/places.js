// What each block on the plan is: its name, the year it went up (none where no source here gives one), and a line
// about it, from the University Archives' "MAC to Millennium" and Facilities Management's record of building 077.
export const PLACES = {
  taliaferro: ["Taliaferro Hall", 1896, "Built between 1894 and 1896."],
  skinner: ["Skinner Building", 1917, "Designed by Howard W. Cutler."],
  patterson: ["H.J. Patterson Hall", 1931, "Renovated in 2017."],
  key: ["Francis Scott Key Hall", 1932, "Built between 1932 and 1940."],
  holzapfel: ["Holzapfel Hall", 1934, "Now part of the Edward St. John Center, behind it."],
  admin: ["Main Administration Building", 1940, "Named for Thomas V. “Mike” Miller Jr. in 2020. Its 41,299 gross square feet hold the offices of the President and the Provost."],
  mariemount: ["Marie Mount Hall", 1940, "Designed by Henry Powell Hopkins. It was Margaret Brent Hall until 1967, and grew at the back in 1980."],
  symons: ["Symons Hall", 1940, "Straight across the Mall from Marie Mount Hall, 528 feet away."],
  woods: ["Woods Hall", 1948, "Designed by Gaudreau & Gaudreau."],
  chincoteague: ["Chincoteague Hall", 1957, "It opened as the Journalism Building, and was renamed after a renovation in 2010 and 2011."],
  library: ["McKeldin Library", 1958, "Named for Governor Theodore R. McKeldin. Henry Powell Hopkins and Allan Burton designed it."],
  mitchell: ["Mitchell Building", 1958, "First called North Administration. Named for Clarence Mitchell Jr. in 1988."],
  tydings: ["Tydings Hall", 1961, "Next to Francis Scott Key Hall, on the south side."],
  jimenez: ["Jiménez Hall", 1962, "Named for the poet Juan Ramón Jiménez, who taught here from 1948 to 1951 and won the Nobel Prize in 1956."],
  lee: ["Lee Building", 1968, "First called South Administration."],
  stjohn: ["Edward St. John Learning and Teaching Center", 2017, "Dedicated in May 2017, where Shriver Laboratory stood from 1938 to 2014."],
  health: ["Health Center", null, "No date found for it, so it shows only at “Today” when you change the year."],
  statue: ["Testudo", 1965, "In front of the library since 1965. Aristide Cianfarani sculpted it as the Class of 1933’s gift."],
  sundial: ["Sundial", null, "A gift from the Class of 1965, the Department of Physics and Astronomy, and friends of Uco Van Wijk. Renovated with the Class of 1990’s donations."],
  fountain: ["Omicron Delta Kappa Fountain", 1990, "Built in 1990 and named in 1997. It is 16 feet wide and 250 feet long."],
  peace: ["Peace Garden", 2003, "Made for the victims of September 11, 2001."],
};
export const BUILDINGS = Object.keys(PLACES).slice(0, 17);
