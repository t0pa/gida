// Uloge igre Fajront, svaka sa svojim prizorima. Isti objekat čitaju server i preglednik.
import { UBISTVA, PREGLEDI, SEBE, PROVJERE, SUMNJE } from './animacije.js';

/**
 * animacije.noc    šta igrač vidi na svom telefonu kad noću izabere nekoga
 * animacije.sebe   isto, kad izabere sebe (samo ko to smije)
 * animacije.jutro  šta ujutro vidi onaj kome je to urađeno. Ako je noćni prizor i ovdje, vidi baš njega, do kraja.
 * Kad ih je više, server izabere jedan. Novi prizor se napiše u animacije.js i doda ovdje.
 */
export const ULOGE = {
  djavo: { ime: 'Đavo', pitanje: 'Koga ubijaš?', animacije: { noc: UBISTVA, jutro: UBISTVA } },
  doktor: { ime: 'Doktor', pitanje: 'Koga spašavaš?', animacije: { noc: PREGLEDI, sebe: SEBE } },
  policajac: { ime: 'Policajac', pitanje: 'Koga provjeravaš?', animacije: { noc: PROVJERE } },
  // civil noću spava, pa se ovaj prizor trenutno ne vidi u igri
  civil: { ime: 'Civil', pitanje: 'Na koga sumnjaš?', animacije: { noc: SUMNJE } },
};
export const prizor = (uloga, kad, ime) => ULOGE[uloga].animacije[kad][ime];
