export type IconType = 'nuggets' | 'burger' | 'sundae' | 'loss';

export interface Prize {
  id: string;
  label: string;
  color: string;
  textColor: string;
  iconType: IconType;
  isLoss?: boolean;
}

export interface UserData {
  firstName: string;
  email: string;
  phone: string;
  optIn: boolean;
  prizeWon?: string;
  qrToken?: string;
  activationTimestamp?: number;
  timestamp?: string;
}

export enum GameState {
  IDLE = 'IDLE',
  FORM_OPEN = 'FORM_OPEN',
  SPINNING = 'SPINNING',

  WON_PENDING = 'WON_PENDING',  // 🎁 gagné mais PAS encore activé (attente 24h)
  WON_ACTIVE = 'WON_ACTIVE',    // ✅ QR activé, utilisable au resto

  PLAYED_LOSS = 'PLAYED_LOSS',  
  DESKTOP_BLOCK = 'DESKTOP_BLOCK'
}
