export const STORAGE_KEYS = {
  STREAK: 'geoflash_streak',
  LAST_DATE: 'geoflash_last_completed_date',
  COMPLETED_TOPICS: 'geoflash_completed_topics',
  XP: 'geoflash_xp',
  XP_SPENT: 'geoflash_xp_spent',
  OWNED_ITEMS: 'geoflash_owned_items'
};

export const SHOP_ITEMS = [
  { id: 'ethiopie-obelisque', pays: 'Éthiopie', flag: '🇪🇹', nom: "Obélisque d'Aksoum", icon: '🗿', pib: '~160 Md$', minLevel: 1, prix: 40 },
  { id: 'egypte-pyramide', pays: 'Égypte', flag: '🇪🇬', nom: 'Pyramide de Gizeh', icon: '🔺', pib: '~400 Md$', minLevel: 1, prix: 60 },
  { id: 'singapour-mbs', pays: 'Singapour', flag: '🇸🇬', nom: 'Marina Bay Sands', icon: '🏙️', pib: '~500 Md$', minLevel: 2, prix: 80 },
  { id: 'bresil-christ', pays: 'Brésil', flag: '🇧🇷', nom: 'Christ Rédempteur', icon: '🗽', pib: '~2 100 Md$', minLevel: 2, prix: 100 },
  { id: 'russie-kremlin', pays: 'Russie', flag: '🇷🇺', nom: 'Le Kremlin', icon: '🏰', pib: '~2 000 Md$', minLevel: 3, prix: 130 },
  { id: 'inde-taj', pays: 'Inde', flag: '🇮🇳', nom: 'Taj Mahal', icon: '🕌', pib: '~3 700 Md$', minLevel: 3, prix: 150 },
  { id: 'france-eiffel', pays: 'France', flag: '🇫🇷', nom: 'Tour Eiffel', icon: '🗼', pib: '~3 000 Md$', minLevel: 4, prix: 180 },
  { id: 'uk-bigben', pays: 'Royaume-Uni', flag: '🇬🇧', nom: 'Big Ben', icon: '🕰️', pib: '~3 300 Md$', minLevel: 4, prix: 180 },
  { id: 'japon-fuji', pays: 'Japon', flag: '🇯🇵', nom: 'Mont Fuji', icon: '🗻', pib: '~4 200 Md$', minLevel: 4, prix: 200 },
  { id: 'chine-muraille', pays: 'Chine', flag: '🇨🇳', nom: 'Grande Muraille', icon: '🧱', pib: '~18 000 Md$', minLevel: 5, prix: 300 },
  { id: 'usa-liberte', pays: 'États-Unis', flag: '🇺🇸', nom: 'Statue de la Liberté', icon: '🗽', pib: '~27 000 Md$', minLevel: 5, prix: 350 }
];

export const GRADES = [
  { min: 0, nom: 'Observateur', badge: '🔭' },
  { min: 100, nom: 'Attaché d\'ambassade', badge: '📄' },
  { min: 250, nom: 'Analyste', badge: '📊' },
  { min: 500, nom: 'Diplomate', badge: '🤝' },
  { min: 1000, nom: 'Stratège mondial', badge: '🌐' }
];
export const TOTAL_CARDS = 5;
