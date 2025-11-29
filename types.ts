
export enum CarCategory {
  CONSUMER = 'Consumer',
  RACE = 'Race',
  CLASSIC = 'Classic'
}

export interface PricePoint {
  timestamp: number;
  price: number;
}

export interface Car {
  id: string;
  name: string;
  category: CarCategory;
  basePrice: number;
  volatility: number; // How much price swings
  manufacturer: string;
  year: number;
  imageUrl?: string;
  currentPrice: number;
  history: PricePoint[];
  change24h: number; // Percentage
}

export interface CompanyFinancial {
  quarter: string;
  revenue: number;
  profit: number;
}

export interface CarSpecs {
  topSpeed: string;
  zeroToSixty: string;
  horsepower: string;
  engine: string;
  funFact: string;
}

export interface MarketAnalysisResponse {
  sentiment: 'BUY' | 'SELL' | 'HOLD';
  confidence: number;
  reasoning: string;
  forecast: string;
  specs: CarSpecs;
}

export interface Dealership {
  name: string;
  address: string;
  uri?: string;
  rating?: string;
  recommendation?: 'BUY' | 'SELL' | 'EXCHANGE';
}
