/* i18n/en-fortune-astro.js — English for astro.html / astro.js UI (mirrors zh-fortune-astro.js). */
(function (root) {
  "use strict";
  var dict = { en: {
    "astro.metaDesc": "Your Sun, Moon and rising signs in Western (tropical) astrology from your birth date, time and province, plus a daily reading from the Moon",
    /* Static text */
    "astro.discNote": "Tropical (Western) signs differ by about 24° from the Thai sidereal zodiac used on the Birth-date Horoscope page, so your sign may differ",
    "astro.tabsAria": "Choose mode",
    "astro.lblDay": "Day",
    "astro.lblMonth": "Month",
    "astro.lblYear": "Birth year",
    "astro.yearPh": "e.g. 1990",
    "astro.eraAria": "Era",
    "astro.eraBE": " BE",
    "astro.eraCE": " CE",
    "astro.lblTime": "Birth time",
    "astro.lblProv": "Birth province",
    "astro.lblTz": "Time zone",
    "astro.tzThai": "Thailand (UTC+7)",
    "astro.noTime": " Birth time unknown (ascendant not calculated)",
    "astro.lblLat": "Latitude (north +)",
    "astro.lblLon": "Longitude (east +)",
    "astro.privacy": "Calculated on this device; birth dates are not uploaded or saved",
    "astro.cardAlt": "Shareable Western astrology card",
    "astro.signsNote": "Date ranges are approximate (may shift by a day each year); use Birth chart for precision",
    "astro.statsOn": " Count sessions and signs on this device (birth dates are not saved)",
    "astro.method": "Sun and Moon positions use low-precision astronomical formulas (error about 0.01–0.02°, a few minutes of time); the ascendant is computed from local sidereal time. Latitudes beyond ±66° are not supported",
    "astro.principle": "Principle: when you choose \"Read it straight\" (after confirming you are 18 or older), unfavourable results are stated plainly as the tradition's rules give them; otherwise the wording stays gentle. No predictions of death, terminal illness or an accident stated as certain or dated; no instructions to stop treatment, invest or end a relationship; no lottery numbers; no paid rituals",
    /* Sign names and attributes */
    "astro.signName": "{s}",
    "astro.sign.0": "Aries", "astro.sign.1": "Taurus", "astro.sign.2": "Gemini", "astro.sign.3": "Cancer",
    "astro.sign.4": "Leo", "astro.sign.5": "Virgo", "astro.sign.6": "Libra", "astro.sign.7": "Scorpio",
    "astro.sign.8": "Sagittarius", "astro.sign.9": "Capricorn", "astro.sign.10": "Aquarius", "astro.sign.11": "Pisces",
    "astro.dates.0": "Mar 21 – Apr 19", "astro.dates.1": "Apr 20 – May 20", "astro.dates.2": "May 21 – Jun 20",
    "astro.dates.3": "Jun 21 – Jul 22", "astro.dates.4": "Jul 23 – Aug 22", "astro.dates.5": "Aug 23 – Sep 22",
    "astro.dates.6": "Sep 23 – Oct 22", "astro.dates.7": "Oct 23 – Nov 21", "astro.dates.8": "Nov 22 – Dec 21",
    "astro.dates.9": "Dec 22 – Jan 19", "astro.dates.10": "Jan 20 – Feb 18", "astro.dates.11": "Feb 19 – Mar 20",
    "astro.kw.0": "Brave · Pioneering · Passionate", "astro.kw.1": "Steady · Aesthetic · Patient", "astro.kw.2": "Communicative · Curious · Adaptable",
    "astro.kw.3": "Warm · Caring · Intuitive", "astro.kw.4": "Confident · Generous · Charismatic", "astro.kw.5": "Detailed · Analytical · Conscientious",
    "astro.kw.6": "Balanced · Artistic · Diplomatic", "astro.kw.7": "Deep · Focused · Magnetic", "astro.kw.8": "Free-spirited · Optimistic · Eager to learn",
    "astro.kw.9": "Disciplined · Ambitious · Responsible", "astro.kw.10": "Original · Forward-thinking · Friendly", "astro.kw.11": "Gentle · Imaginative · Empathetic",
    "astro.ruler.0": "Mars", "astro.ruler.1": "Venus", "astro.ruler.2": "Mercury", "astro.ruler.3": "Moon",
    "astro.ruler.4": "Sun", "astro.ruler.5": "Mercury", "astro.ruler.6": "Venus", "astro.ruler.7": "Mars and Pluto",
    "astro.ruler.8": "Jupiter", "astro.ruler.9": "Saturn", "astro.ruler.10": "Saturn and Uranus", "astro.ruler.11": "Jupiter and Neptune",
    "astro.rulerLabel": "Ruling planet: {r}",
    "astro.el.fire": "Fire", "astro.el.earth": "Earth", "astro.el.air": "Air", "astro.el.water": "Water",
    "astro.elkw.fire": "Energy, passion", "astro.elkw.earth": "Stability, practicality", "astro.elkw.air": "Thinking, communication", "astro.elkw.water": "Feeling, intuition",
    "astro.mode.cardinal": "Cardinal (initiating)", "astro.mode.fixed": "Fixed (sustaining)", "astro.mode.mutable": "Mutable (adapting)",
    /* Form dropdowns */
    "astro.optDay": "Day", "astro.dayN": "{d}", "astro.optMonth": "Month",
    "astro.month.1": "January", "astro.month.2": "February", "astro.month.3": "March", "astro.month.4": "April", "astro.month.5": "May", "astro.month.6": "June",
    "astro.month.7": "July", "astro.month.8": "August", "astro.month.9": "September", "astro.month.10": "October", "astro.month.11": "November", "astro.month.12": "December",
    "astro.prov.0": "Bangkok", "astro.prov.1": "Chiang Mai", "astro.prov.2": "Chiang Rai", "astro.prov.3": "Lampang", "astro.prov.4": "Phitsanulok",
    "astro.prov.5": "Nakhon Sawan", "astro.prov.6": "Khon Kaen", "astro.prov.7": "Udon Thani", "astro.prov.8": "Korat (Nakhon Ratchasima)", "astro.prov.9": "Ubon Ratchathani",
    "astro.prov.10": "Nong Khai", "astro.prov.11": "Roi Et", "astro.prov.12": "Buriram", "astro.prov.13": "Nakhon Pathom", "astro.prov.14": "Nonthaburi",
    "astro.prov.15": "Pathum Thani", "astro.prov.16": "Samut Prakan", "astro.prov.17": "Ayutthaya", "astro.prov.18": "Kanchanaburi", "astro.prov.19": "Ratchaburi",
    "astro.prov.20": "Chonburi", "astro.prov.21": "Rayong", "astro.prov.22": "Chanthaburi", "astro.prov.23": "Prachuap Khiri Khan", "astro.prov.24": "Surat Thani",
    "astro.prov.25": "Nakhon Si Thammarat", "astro.prov.26": "Phuket", "astro.prov.27": "Krabi", "astro.prov.28": "Songkhla (Hat Yai)", "astro.prov.29": "Pattani",
    "astro.prov.30": "Yala",
    "astro.provCustom": "Enter coordinates manually",
    "astro.err.year": "Birth year must be between 1900–2100 CE (2443–2643 BE)",
    "astro.err.month": "Select a month",
    "astro.err.day": "This month has no such day; please choose again",
    "astro.err.latlon": "Invalid coordinates (latitude must be within ±66°)",
    /* Results */
    "astro.wheelAria": "Chart wheel: Sun in {sun}, Moon in {moon}",
    "astro.wheelAriaAsc": ", ascendant {asc}",
    "astro.noAsc": "Enter birth time and place to calculate the ascendant",
    "astro.roleSun": "☉ Sun sign · Self",
    "astro.roleMoon": "☽ Moon sign · Emotions",
    "astro.roleAsc": "ASC Ascendant · First impression",
    "astro.sunAlt": "The Sun changed signs on this day; adding a birth time improves accuracy",
    "astro.moonAlt": "The Moon moved from {a} to {b} on this day; adding a birth time improves accuracy",
    "astro.balance": "Element balance",
    "astro.domLabel": "Dominant element:",
    "astro.weights": "(weights: Sun 3 · Moon 2 · Ascendant 2)",
    "astro.rdTitle": "Birth chart reading",
    "astro.dailyH": "Today's outlook for {sign}",
    "astro.dailyMoon1": "Today the Moon is in ",
    "astro.dailyMoon2": "— passing through your ",
    "astro.dailyMoon3": " counted from your sign",
    "astro.dailyNote": "The Moon changes signs every two to three days, so the daily outlook changes with it",
    "astro.dailyRdTitle": "Today's reading",
    "astro.statSun": "Sun signs",
    "astro.statMoon": "Moon signs",
    /* Share card */
    "astro.cardKind": "Western Astrology",
    "astro.cardSub": "Sun · Moon",
    "astro.cardSubAsc": " · Ascendant",
    "astro.cardDom": "Dominant element: {el} — {kw}",
    "astro.cardFoot": "Based on astrological principles, which are a matter of personal belief. Please use your own judgement. · Tropical zodiac",
    "astro.shareTitle": "Western Astrology — LENSIQ",
    /* References */
    "astro.src.0": "Jean Meeus, Astronomical Algorithms 2nd ed. — ch. 13/14 (ascendant), ch. 22 (nutation), ch. 25 (Sun), ch. 47 (Moon)",
    "astro.src.1": "Paul Schlyter: How to compute planetary positions (low-precision formulas)",
    "astro.src.2": "Wikipedia: Ascendant (ascendant formula)",
    "astro.src.3": "Wikipedia: Astrological sign (tropical signs, elements and modalities)"
  } };
  if (root.LQI18N && typeof root.LQI18N.add === "function") root.LQI18N.add(dict);
  else (root.LQI18N_Q = root.LQI18N_Q || []).push(dict);
  if (typeof module === "object" && module.exports) module.exports = dict;
})(typeof window !== "undefined" ? window : globalThis);
/* seo-faq-1229: text of the visible FAQ block (tools/seo-1229-data.mjs) */
(function (root) {
  "use strict";
  var dict = {
    "en": {
      "seo.faq.h": "Frequently asked questions",
      "seo.astro.q1": "What are the Big Three?",
      "seo.astro.a1": "The Sun sign, the Moon sign and the rising sign (ascendant).",
      "seo.astro.q2": "Can I use it without my birth time?",
      "seo.astro.a2": "Hold off on concluding the rising sign, because it depends on the birth time.",
      "seo.astro.q3": "Why do I need to give a province?",
      "seo.astro.a3": "The birthplace is used to work out the horizon at the moment of birth."
    }
  };
  if (root.LQI18N && typeof root.LQI18N.add === "function") root.LQI18N.add(dict);
  else (root.LQI18N_Q = root.LQI18N_Q || []).push(dict);
})(typeof window !== "undefined" ? window : globalThis);
