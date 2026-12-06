import type { StaticImageData } from 'next/image';
import cabelosImg from '@/src/assets/images/service_cabelos.jpg';
import manicureImg from '@/src/assets/images/service_manicure.jpg';
import pedicureImg from '@/src/assets/images/service_pedicure.jpg';
import esteticaFacialImg from '@/src/assets/images/service_estetica_facial.jpg';
import maquiagemImg from '@/src/assets/images/service_maquiagem.jpg';
import depilacaoImg from '@/src/assets/images/service_depilacao.jpg';
import comboRealImg from '@/src/assets/images/service_combo_real_clean_1794706687303.jpg';
import pomadaMatteImg from '@/src/assets/images/product_pomada_matte_1794706660665.jpg';
import barberMateusImg from '@/src/assets/images/barber_mateus_silva_1794706660109.jpg';
import barberLucasImg from '@/src/assets/images/barber_lucas_andrade_1794706661827.jpg';
import barberThomasImg from '@/src/assets/images/barber_thomas_ross_1794706662515.jpg';

export type ServiceImageKey =
  | 'cabelos'
  | 'manicure'
  | 'pedicure'
  | 'estetica_facial'
  | 'maquiagem'
  | 'depilacao'
  | 'combo_real';

export const SERVICE_IMAGES: Record<ServiceImageKey, StaticImageData> = {
  cabelos: cabelosImg,
  manicure: manicureImg,
  pedicure: pedicureImg,
  estetica_facial: esteticaFacialImg,
  maquiagem: maquiagemImg,
  depilacao: depilacaoImg,
  combo_real: comboRealImg,
};

export const PRODUCT_IMAGE: StaticImageData = pomadaMatteImg;

export const BARBER_IMAGES: Record<'mateus' | 'lucas' | 'thomas', StaticImageData> = {
  mateus: barberMateusImg,
  lucas: barberLucasImg,
  thomas: barberThomasImg,
};
