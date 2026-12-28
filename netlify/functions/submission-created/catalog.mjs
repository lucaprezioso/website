// Use the public price sources in this very deployment.
import italia from '../../../data/packages.json' with { type: 'json' };
import portofino from '../../../data/portofino-packages.json' with { type: 'json' };
export const packages = { '458': italia.packages, portofino: portofino.packages };
export const pickups = {
  "NANIKON": {
    "en": "Nänikon",
    "de": "Nänikon",
    "it": "Nänikon"
  },
  "ZURICH_AIRPORT": {
    "en": "Zurich Airport",
    "de": "Flughafen Zürich",
    "it": "Aeroporto di Zurigo"
  },
  "ZURICH": {
    "en": "Zurich",
    "de": "Zürich",
    "it": "Zurigo"
  },
  "WINTERTHUR": {
    "en": "Winterthur",
    "de": "Winterthur",
    "it": "Winterthur"
  },
  "ZUG": {
    "en": "Zug",
    "de": "Zug",
    "it": "Zugo"
  },
  "AARGAU": {
    "en": "Aargau (Aarau)",
    "de": "Aargau (Aarau)",
    "it": "Argovia (Aarau)"
  },
  "LUCERNE": {
    "en": "Lucerne",
    "de": "Luzern",
    "it": "Lucerna"
  },
  "ST_GALLEN": {
    "en": "St. Gallen",
    "de": "St. Gallen",
    "it": "San Gallo"
  },
  "BERN": {
    "en": "Bern",
    "de": "Bern",
    "it": "Berna"
  },
  "SOLOTHURN": {
    "en": "Solothurn",
    "de": "Solothurn",
    "it": "Soletta"
  },
  "BASEL": {
    "en": "Basel",
    "de": "Basel",
    "it": "Basilea"
  },
  "BIEL": {
    "en": "Biel",
    "de": "Biel",
    "it": "Bienne"
  },
  "CHUR": {
    "en": "Chur",
    "de": "Chur",
    "it": "Coira"
  },
  "ALTDORF": {
    "en": "Altdorf UR (for Andermatt)",
    "de": "Altdorf UR (für Andermatt)",
    "it": "Altdorf UR (per Andermatt)"
  },
  "CHUR_DAVOS": {
    "en": "Chur (for Davos)",
    "de": "Chur (für Davos)",
    "it": "Coira (per Davos)"
  },
  "OTHER": {
    "en": "Other",
    "de": "Andere",
    "it": "Altro"
  }
};

export function handover(place, p) {
  if (place === 'NANIKON') return 0;
  if (place === 'ZURICH_AIRPORT') return !p ? null : p.id === 'P3_U' ? 50 : 0;
  if (place === 'ZURICH' || place === 'WINTERTHUR') {
    return !p ? null : ['P3_U', 'P6_L', 'P6_U'].includes(p.id) ? 80 : 0;
  }
  if (['ZUG', 'AARGAU'].includes(place)) return 140;
  if (['LUCERNE', 'ST_GALLEN'].includes(place)) return 190;
  if (['BERN', 'SOLOTHURN', 'BASEL', 'BIEL', 'CHUR', 'ALTDORF', 'CHUR_DAVOS'].includes(place)) return 290;
  return null;
}

// Keep cents exactly distinguishable when converted back to a CHF number.
export function validBudget(value) {
  return typeof value === 'string' && /^\d{1,13}$/.test(value) && Number(value) > 0;
}

