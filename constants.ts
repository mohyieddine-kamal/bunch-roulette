import { Prize } from './types';

// Lots affichés sur la roue. Le tirage réel est fait dans la base
// (fonction play_wheel de supabase_schema.sql) : les libellés des lots
// gagnants doivent être identiques des deux côtés.
export const PRIZES: Prize[] = [
  { 
    id: 'nuggets', 
    label: '4 Nuggets', 
    color: '#ffffff', 
    textColor: '#000000', 
    iconType: 'nuggets' 
  },
  { 
    id: 'loss_1', 
    label: 'PERDU', 
    color: '#111827', // Dark gray/black
    textColor: '#ffffff', 
    iconType: 'loss', 
    isLoss: true 
  },
  { 
    id: 'burger', 
    label: 'Double Cheese', 
    color: '#ffffff', 
    textColor: '#000000', 
    iconType: 'burger' 
  },
  { 
    id: 'loss_2', 
    label: 'PERDU', 
    color: '#111827', 
    textColor: '#ffffff', 
    iconType: 'loss', 
    isLoss: true 
  },
  { 
    id: 'sundae', 
    label: 'Sundae', 
    color: '#ffffff', 
    textColor: '#000000', 
    iconType: 'sundae' 
  },
  { 
    id: 'loss_3', 
    label: 'PERDU', 
    color: '#111827', 
    textColor: '#ffffff', 
    iconType: 'loss', 
    isLoss: true 
  },
];