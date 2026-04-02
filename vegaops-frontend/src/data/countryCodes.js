/**
 * International dialing codes used in phone number inputs.
 * Each entry uses a unique key combining country name and code to avoid
 * duplicate-key issues (e.g. US and Canada both use +1).
 */
export const COUNTRY_CODES = [
  // North Africa
  { code: "+216", country: "Tunisia", flag: "\u{1F1F9}\u{1F1F3}" },
  { code: "+213", country: "Algeria", flag: "\u{1F1E9}\u{1F1FF}" },
  { code: "+212", country: "Morocco", flag: "\u{1F1F2}\u{1F1E6}" },
  { code: "+20", country: "Egypt", flag: "\u{1F1EA}\u{1F1EC}" },
  { code: "+218", country: "Libya", flag: "\u{1F1F1}\u{1F1FE}" },
  { code: "+222", country: "Mauritania", flag: "\u{1F1F2}\u{1F1F7}" },
  { code: "+249", country: "Sudan", flag: "\u{1F1F8}\u{1F1E9}" },
  // Sub-Saharan Africa
  { code: "+234", country: "Nigeria", flag: "\u{1F1F3}\u{1F1EC}" },
  { code: "+27", country: "South Africa", flag: "\u{1F1FF}\u{1F1E6}" },
  { code: "+254", country: "Kenya", flag: "\u{1F1F0}\u{1F1EA}" },
  { code: "+233", country: "Ghana", flag: "\u{1F1EC}\u{1F1ED}" },
  { code: "+251", country: "Ethiopia", flag: "\u{1F1EA}\u{1F1F9}" },
  { code: "+255", country: "Tanzania", flag: "\u{1F1F9}\u{1F1FF}" },
  { code: "+256", country: "Uganda", flag: "\u{1F1FA}\u{1F1EC}" },
  { code: "+225", country: "Ivory Coast", flag: "\u{1F1E8}\u{1F1EE}" },
  { code: "+221", country: "Senegal", flag: "\u{1F1F8}\u{1F1F3}" },
  { code: "+237", country: "Cameroon", flag: "\u{1F1E8}\u{1F1F2}" },
  { code: "+243", country: "DR Congo", flag: "\u{1F1E8}\u{1F1E9}" },
  { code: "+250", country: "Rwanda", flag: "\u{1F1F7}\u{1F1FC}" },
  { code: "+258", country: "Mozambique", flag: "\u{1F1F2}\u{1F1FF}" },
  { code: "+263", country: "Zimbabwe", flag: "\u{1F1FF}\u{1F1FC}" },
  // North America
  { code: "+1", country: "United States", flag: "\u{1F1FA}\u{1F1F8}" },
  { code: "+1", country: "Canada", flag: "\u{1F1E8}\u{1F1E6}" },
  { code: "+52", country: "Mexico", flag: "\u{1F1F2}\u{1F1FD}" },
  // Central America & Caribbean
  { code: "+506", country: "Costa Rica", flag: "\u{1F1E8}\u{1F1F7}" },
  { code: "+507", country: "Panama", flag: "\u{1F1F5}\u{1F1E6}" },
  { code: "+503", country: "El Salvador", flag: "\u{1F1F8}\u{1F1FB}" },
  { code: "+502", country: "Guatemala", flag: "\u{1F1EC}\u{1F1F9}" },
  { code: "+509", country: "Haiti", flag: "\u{1F1ED}\u{1F1F9}" },
  { code: "+1809", country: "Dominican Republic", flag: "\u{1F1E9}\u{1F1F4}" },
  { code: "+1876", country: "Jamaica", flag: "\u{1F1EF}\u{1F1F2}" },
  { code: "+1868", country: "Trinidad & Tobago", flag: "\u{1F1F9}\u{1F1F9}" },
  // South America
  { code: "+55", country: "Brazil", flag: "\u{1F1E7}\u{1F1F7}" },
  { code: "+54", country: "Argentina", flag: "\u{1F1E6}\u{1F1F7}" },
  { code: "+57", country: "Colombia", flag: "\u{1F1E8}\u{1F1F4}" },
  { code: "+56", country: "Chile", flag: "\u{1F1E8}\u{1F1F1}" },
  { code: "+51", country: "Peru", flag: "\u{1F1F5}\u{1F1EA}" },
  { code: "+58", country: "Venezuela", flag: "\u{1F1FB}\u{1F1EA}" },
  { code: "+593", country: "Ecuador", flag: "\u{1F1EA}\u{1F1E8}" },
  { code: "+598", country: "Uruguay", flag: "\u{1F1FA}\u{1F1FE}" },
  { code: "+595", country: "Paraguay", flag: "\u{1F1F5}\u{1F1FE}" },
  { code: "+591", country: "Bolivia", flag: "\u{1F1E7}\u{1F1F4}" },
  // Western Europe
  { code: "+44", country: "United Kingdom", flag: "\u{1F1EC}\u{1F1E7}" },
  { code: "+33", country: "France", flag: "\u{1F1EB}\u{1F1F7}" },
  { code: "+49", country: "Germany", flag: "\u{1F1E9}\u{1F1EA}" },
  { code: "+39", country: "Italy", flag: "\u{1F1EE}\u{1F1F9}" },
  { code: "+34", country: "Spain", flag: "\u{1F1EA}\u{1F1F8}" },
  { code: "+31", country: "Netherlands", flag: "\u{1F1F3}\u{1F1F1}" },
  { code: "+32", country: "Belgium", flag: "\u{1F1E7}\u{1F1EA}" },
  { code: "+41", country: "Switzerland", flag: "\u{1F1E8}\u{1F1ED}" },
  { code: "+43", country: "Austria", flag: "\u{1F1E6}\u{1F1F9}" },
  { code: "+352", country: "Luxembourg", flag: "\u{1F1F1}\u{1F1FA}" },
  { code: "+353", country: "Ireland", flag: "\u{1F1EE}\u{1F1EA}" },
  { code: "+351", country: "Portugal", flag: "\u{1F1F5}\u{1F1F9}" },
  // Northern Europe
  { code: "+46", country: "Sweden", flag: "\u{1F1F8}\u{1F1EA}" },
  { code: "+47", country: "Norway", flag: "\u{1F1F3}\u{1F1F4}" },
  { code: "+45", country: "Denmark", flag: "\u{1F1E9}\u{1F1F0}" },
  { code: "+358", country: "Finland", flag: "\u{1F1EB}\u{1F1EE}" },
  { code: "+354", country: "Iceland", flag: "\u{1F1EE}\u{1F1F8}" },
  // Eastern Europe
  { code: "+48", country: "Poland", flag: "\u{1F1F5}\u{1F1F1}" },
  { code: "+420", country: "Czech Republic", flag: "\u{1F1E8}\u{1F1FF}" },
  { code: "+421", country: "Slovakia", flag: "\u{1F1F8}\u{1F1F0}" },
  { code: "+36", country: "Hungary", flag: "\u{1F1ED}\u{1F1FA}" },
  { code: "+40", country: "Romania", flag: "\u{1F1F7}\u{1F1F4}" },
  { code: "+359", country: "Bulgaria", flag: "\u{1F1E7}\u{1F1EC}" },
  { code: "+380", country: "Ukraine", flag: "\u{1F1FA}\u{1F1E6}" },
  { code: "+370", country: "Lithuania", flag: "\u{1F1F1}\u{1F1F9}" },
  { code: "+371", country: "Latvia", flag: "\u{1F1F1}\u{1F1FB}" },
  { code: "+372", country: "Estonia", flag: "\u{1F1EA}\u{1F1EA}" },
  { code: "+381", country: "Serbia", flag: "\u{1F1F7}\u{1F1F8}" },
  { code: "+385", country: "Croatia", flag: "\u{1F1ED}\u{1F1F7}" },
  { code: "+386", country: "Slovenia", flag: "\u{1F1F8}\u{1F1EE}" },
  // Southern Europe
  { code: "+30", country: "Greece", flag: "\u{1F1EC}\u{1F1F7}" },
  { code: "+356", country: "Malta", flag: "\u{1F1F2}\u{1F1F9}" },
  { code: "+357", country: "Cyprus", flag: "\u{1F1E8}\u{1F1FE}" },
  // Middle East
  { code: "+971", country: "UAE", flag: "\u{1F1E6}\u{1F1EA}" },
  { code: "+966", country: "Saudi Arabia", flag: "\u{1F1F8}\u{1F1E6}" },
  { code: "+974", country: "Qatar", flag: "\u{1F1F6}\u{1F1E6}" },
  { code: "+965", country: "Kuwait", flag: "\u{1F1F0}\u{1F1FC}" },
  { code: "+973", country: "Bahrain", flag: "\u{1F1E7}\u{1F1ED}" },
  { code: "+968", country: "Oman", flag: "\u{1F1F4}\u{1F1F2}" },
  { code: "+962", country: "Jordan", flag: "\u{1F1EF}\u{1F1F4}" },
  { code: "+961", country: "Lebanon", flag: "\u{1F1F1}\u{1F1E7}" },
  { code: "+964", country: "Iraq", flag: "\u{1F1EE}\u{1F1F6}" },
  { code: "+972", country: "Israel", flag: "\u{1F1EE}\u{1F1F1}" },
  { code: "+90", country: "Turkey", flag: "\u{1F1F9}\u{1F1F7}" },
  { code: "+98", country: "Iran", flag: "\u{1F1EE}\u{1F1F7}" },
  // South Asia
  { code: "+91", country: "India", flag: "\u{1F1EE}\u{1F1F3}" },
  { code: "+92", country: "Pakistan", flag: "\u{1F1F5}\u{1F1F0}" },
  { code: "+880", country: "Bangladesh", flag: "\u{1F1E7}\u{1F1E9}" },
  { code: "+94", country: "Sri Lanka", flag: "\u{1F1F1}\u{1F1F0}" },
  { code: "+977", country: "Nepal", flag: "\u{1F1F3}\u{1F1F5}" },
  // East Asia
  { code: "+86", country: "China", flag: "\u{1F1E8}\u{1F1F3}" },
  { code: "+81", country: "Japan", flag: "\u{1F1EF}\u{1F1F5}" },
  { code: "+82", country: "South Korea", flag: "\u{1F1F0}\u{1F1F7}" },
  { code: "+852", country: "Hong Kong", flag: "\u{1F1ED}\u{1F1F0}" },
  { code: "+886", country: "Taiwan", flag: "\u{1F1F9}\u{1F1FC}" },
  { code: "+976", country: "Mongolia", flag: "\u{1F1F2}\u{1F1F3}" },
  // Southeast Asia
  { code: "+65", country: "Singapore", flag: "\u{1F1F8}\u{1F1EC}" },
  { code: "+60", country: "Malaysia", flag: "\u{1F1F2}\u{1F1FE}" },
  { code: "+62", country: "Indonesia", flag: "\u{1F1EE}\u{1F1E9}" },
  { code: "+63", country: "Philippines", flag: "\u{1F1F5}\u{1F1ED}" },
  { code: "+66", country: "Thailand", flag: "\u{1F1F9}\u{1F1ED}" },
  { code: "+84", country: "Vietnam", flag: "\u{1F1FB}\u{1F1F3}" },
  { code: "+95", country: "Myanmar", flag: "\u{1F1F2}\u{1F1F2}" },
  { code: "+855", country: "Cambodia", flag: "\u{1F1F0}\u{1F1ED}" },
  // Oceania
  { code: "+61", country: "Australia", flag: "\u{1F1E6}\u{1F1FA}" },
  { code: "+64", country: "New Zealand", flag: "\u{1F1F3}\u{1F1FF}" },
  { code: "+679", country: "Fiji", flag: "\u{1F1EB}\u{1F1EF}" },
  { code: "+675", country: "Papua New Guinea", flag: "\u{1F1F5}\u{1F1EC}" },
];

/**
 * Find a country by its unique key (country-code combo).
 * Handles the +1 duplicate (US/Canada) by matching on country name.
 */
export const findCountryByKey = (code, country) =>
  COUNTRY_CODES.find((c) => c.code === code && c.country === country);
