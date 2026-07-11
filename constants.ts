import { Prize } from './types';

// INSTRUCTIONS FOR GOOGLE SHEETS:
// 1. Open https://sheets.google.com/create
// 2. Extensions > Apps Script
// 3. Paste the code found in 'services/googleSheetService.ts' comments.
// 4. Deploy > New Deployment > Type: Web App > Access: Anyone > Deploy.
// 5. Copy the URL and paste it below.

export const GOOGLE_SHEET_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzia6AdvzB_hXYQBk3RzOOIwfqo6DkKYnKFifyiEkHuEe0Je5PxD2ZDBbff0voKC7DpmQ/exec"; 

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