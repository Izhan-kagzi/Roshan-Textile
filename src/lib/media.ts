import heroLeatherEditorial from '../assets/images/hero_leather_editorial_1796668629176.jpg';
import heroFragranceEditorial from '../assets/images/hero_fragrance_editorial_1796668629141.jpg';
import catMensAccessories from '../assets/images/cat_mens_accessories_1796668629331.jpg';
import catFragrance from '../assets/images/cat_fragrance_1796668628678.jpg';
import catPersonalCare from '../assets/images/cat_personal_care_1796668629476.jpg';
import editorialCraftsmanship from '../assets/images/editorial_craftsmanship_1796668629133.jpg';

export const MEDIA_ASSETS = {
  heroLeatherEditorial,
  heroFragranceEditorial,
  catMensAccessories,
  catFragrance,
  catPersonalCare,
  editorialCraftsmanship,
};

const ASSET_MAP: Record<string, string> = {
  '/src/assets/images/hero_leather_editorial_1796668629176.jpg': heroLeatherEditorial,
  '/src/assets/images/hero_fragrance_editorial_1796668629141.jpg': heroFragranceEditorial,
  '/src/assets/images/cat_mens_accessories_1796668629331.jpg': catMensAccessories,
  '/src/assets/images/cat_fragrance_1796668628678.jpg': catFragrance,
  '/src/assets/images/cat_personal_care_1796668629476.jpg': catPersonalCare,
  '/src/assets/images/editorial_craftsmanship_1796668629133.jpg': editorialCraftsmanship,
};

export function resolveMediaUrl(url?: string): string {
  if (!url) return heroLeatherEditorial;
  if (ASSET_MAP[url]) return ASSET_MAP[url];
  // Block legacy external placeholder URLs from failing
  if (url.includes('unsplash.com') || url.includes('picsum.photos')) {
    return catMensAccessories;
  }
  return url;
}
