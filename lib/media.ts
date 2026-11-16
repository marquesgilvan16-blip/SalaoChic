import type { StaticImageData } from 'next/image';
import skinFadeImg from '@/src/assets/images/service_skin_fade_1794706659029.jpg';
import tesouraImg from '@/src/assets/images/service_tesoura_1794802485596.jpg';
import barbaTerapiaImg from '@/src/assets/images/service_barba_terapia_1794706660120.jpg';
import sobrancelhaImg from '@/src/assets/images/service_sobrancelha_1794801167466.jpg';
import comboRealImg from '@/src/assets/images/service_combo_real_clean_1794706687303.jpg';
import pomadaMatteImg from '@/src/assets/images/product_pomada_matte_1794706660665.jpg';
import barberMateusImg from '@/src/assets/images/barber_mateus_silva_1794706660109.jpg';
import barberLucasImg from '@/src/assets/images/barber_lucas_andrade_1794706661827.jpg';
import barberThomasImg from '@/src/assets/images/barber_thomas_ross_1794706662515.jpg';

export const SERVICE_IMAGES: Record<
  'skin_fade' | 'tesoura' | 'barba_terapia' | 'sobrancelha' | 'combo_real',
  StaticImageData
> = {
  skin_fade: skinFadeImg,
  tesoura: tesouraImg,
  barba_terapia: barbaTerapiaImg,
  sobrancelha: sobrancelhaImg,
  combo_real: comboRealImg,
};

export const PRODUCT_IMAGE: StaticImageData = pomadaMatteImg;

export const BARBER_IMAGES: Record<'mateus' | 'lucas' | 'thomas', StaticImageData> = {
  mateus: barberMateusImg,
  lucas: barberLucasImg,
  thomas: barberThomasImg,
};
