
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Car, CarCategory, PricePoint, MarketAnalysisResponse, Dealership } from './types';
import { INITIAL_CARS, COMPANY_FINANCIALS } from './constants';
import { analyzeCarMarket, generateCarData, findDealerships } from './services/geminiService';
import TradingChart from './components/TradingChart';
import CompanyFinancials from './components/CompanyFinancials';

// --- Currency Config ---
const CURRENCIES = {
  USD: { code: 'USD', symbol: '$', rate: 1.0, flag: '🇺🇸' },
  EUR: { code: 'EUR', symbol: '€', rate: 0.92, flag: '🇪🇺' },
  GBP: { code: 'GBP', symbol: '£', rate: 0.79, flag: '🇬🇧' },
  JPY: { code: 'JPY', symbol: '¥', rate: 150.5, flag: '🇯🇵' },
  CAD: { code: 'CAD', symbol: 'C$', rate: 1.36, flag: '🇨🇦' },
  AED: { code: 'AED', symbol: 'AED ', rate: 3.67, flag: '🇦🇪' },
  INR: { code: 'INR', symbol: '₹', rate: 83.5, flag: '🇮🇳' },
};

// --- Icons ---
const TrendingUp = () => <svg className="w-4 h-4 text-trade-success" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>;
const TrendingDown = () => <svg className="w-4 h-4 text-trade-danger" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6" /></svg>;
const LockIcon = () => <svg className="w-4 h-4 text-trade-gold" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>;
const PlusIcon = () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>;
const MapPinIcon = () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>;
const ExternalLinkIcon = () => <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>;

// --- Helper: Get Marketplaces ---
const getMarketplaces = (carName: string, category: CarCategory, currencyCode: string): Dealership[] => {
  const encoded = encodeURIComponent(carName);
  const markets: Dealership[] = [];

  // 1. AutoTempest (US/Global Aggregator)
  markets.push({
      name: "AutoTempest",
      address: "North America / Global",
      uri: `https://www.autotempest.com/results?keywords=${encoded}`,
      recommendation: 'BUY',
      rating: 'Aggregator'
  });

  // 2. Dubizzle (UAE - Highly Requested)
  markets.push({
      name: "Dubizzle",
      address: "UAE / Middle East",
      uri: `https://uae.dubizzle.com/motors/used-cars/?keywords=${encoded}`,
      recommendation: 'BUY',
      rating: '4.9'
  });

  // 3. AutoScout24 (Europe)
  markets.push({
      name: "AutoScout24",
      address: "European Market",
      uri: `https://www.autoscout24.com/lst?q=${encoded}`,
      recommendation: 'BUY',
      rating: '4.8'
  });

  // 4. JamesEdition (Luxury - Priority for Race/Premium)
  if (category === CarCategory.RACE || category === CarCategory.CLASSIC) {
      markets.push({
          name: "JamesEdition",
          address: "Luxury Global Market",
          uri: `https://www.jamesedition.com/cars?q=${encoded}`,
          recommendation: 'BUY',
          rating: 'Premium'
      });
  }

  // 5. Regional Specialists (DubiCars, CarSwitch)
  markets.push({
      name: "DubiCars",
      address: "UAE / Export Center",
      uri: `https://www.dubicars.com/search?q=${encoded}`,
      recommendation: 'BUY',
      rating: '4.7'
  });
  
  markets.push({
      name: "CarSwitch",
      address: "Certified Used Cars",
      uri: `https://carswitch.com/uae/used-cars/search?q=${encoded}`,
      recommendation: 'BUY',
      rating: '4.8'
  });

  // 6. CARS24 (Split by region preference)
  if (currencyCode === 'AED') {
    markets.push({
      name: "CARS24 (UAE)",
      address: "UAE Direct Buy/Sell",
      uri: `https://www.cars24.ae/buy-used-cars-uae/?search=${encoded}`,
      recommendation: 'BUY',
      rating: '4.7'
    });
  } else {
      markets.push({
          name: "CARS24 (Global)",
          address: "International Market",
          uri: `https://www.cars24.com/buy-used-cars/?search=${encoded}`,
          recommendation: 'BUY',
          rating: '4.6'
      });
  }

  // 7. Carro (Asia)
  markets.push({
      name: "Carro",
      address: "Asia Pacific Market",
      uri: `https://carro.co/used-cars?query=${encoded}`,
      recommendation: 'BUY',
      rating: '4.7'
  });

  return markets;
};

function App() {
  const [cars, setCars] = useState<Car[]>(INITIAL_CARS);
  const [selectedCarId, setSelectedCarId] = useState<string>(INITIAL_CARS[0].id);
  const [isPremium, setIsPremium] = useState<boolean>(false);
  const [analysis, setAnalysis] = useState<MarketAnalysisResponse | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  
  // New State
  const [newCarQuery, setNewCarQuery] = useState('');
  const [isAddingCar, setIsAddingCar] = useState(false);
  const [userLocation, setUserLocation] = useState<{lat: number, lng: number} | null>(null);
  const [dealerships, setDealerships] = useState<Dealership[]>([]);
  const [isFindingDealers, setIsFindingDealers] = useState(false);
  const [currencyCode, setCurrencyCode] = useState<keyof typeof CURRENCIES>('USD');

  const selectedCar = cars.find(c => c.id === selectedCarId) || cars[0];
  const currency = CURRENCIES[currencyCode];
  
  // Debounce reference
  const analysisTimeoutRef = useRef<number | null>(null);

  // --- Helper: Currency Formatter ---
  const formatMoney = (amount: number) => {
    return `${currency.symbol}${(amount * currency.rate).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
  };

  // --- Logic: Location ---
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
      }, (err) => {
        console.warn("Geolocation access denied or failed", err);
      });
    }
  }, []);

  // --- Logic: Simulate Price Ticking ---
  useEffect(() => {
    // Generate initial history for all cars if empty
    const now = Date.now();
    setCars(prevCars => prevCars.map(car => {
      if (car.history.length === 0) {
        const history: PricePoint[] = [];
        let price = car.basePrice;
        for (let i = 50; i >= 0; i--) {
          price = price * (1 + (Math.random() * car.volatility - (car.volatility/2)));
          history.push({ timestamp: now - (i * 2000), price });
        }
        return { ...car, history, currentPrice: price };
      }
      return car;
    }));

    const interval = setInterval(() => {
      setCars(prevCars => prevCars.map(car => {
        const lastPrice = car.currentPrice;
        const changePercent = (Math.random() * car.volatility) - (car.volatility / 2); // Random fluctuation
        const newPrice = lastPrice * (1 + changePercent);
        
        const newPoint: PricePoint = {
          timestamp: Date.now(),
          price: newPrice
        };

        const newHistory = [...car.history.slice(-50), newPoint]; // Keep last 50 points
        const change24h = ((newPrice - car.basePrice) / car.basePrice) * 100;

        return {
          ...car,
          currentPrice: newPrice,
          history: newHistory,
          change24h
        };
      }));
    }, 2000); // Update every 2 seconds

    return () => clearInterval(interval);
  }, []);

  // --- Logic: AI Analysis with Debounce ---
  useEffect(() => {
    // Clear previous timeout
    if (analysisTimeoutRef.current) {
      clearTimeout(analysisTimeoutRef.current);
    }

    setAnalysis(null);
    setIsAnalyzing(true);
    setDealerships([]); // Reset dealerships on car switch

    // Set new timeout (Debounce 800ms)
    analysisTimeoutRef.current = window.setTimeout(async () => {
      const result = await analyzeCarMarket(selectedCar);
      setAnalysis(result);
      setIsAnalyzing(false);
    }, 800);

    return () => {
      if (analysisTimeoutRef.current) {
        clearTimeout(analysisTimeoutRef.current);
      }
    };
  }, [selectedCarId]); 

  // --- Logic: Add Car ---
  const handleAddCar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCarQuery.trim()) return;

    setIsAddingCar(true);
    try {
      const data = await generateCarData(newCarQuery);
      if (data.name && data.basePrice) {
         const newCar: Car = {
            id: `c-${Date.now()}`,
            name: data.name,
            category: (data.category as CarCategory) || CarCategory.CONSUMER,
            basePrice: data.basePrice,
            volatility: data.volatility || 0.03,
            manufacturer: data.manufacturer || 'Unknown',
            year: data.year || new Date().getFullYear(),
            currentPrice: data.basePrice,
            history: [], // Will be auto-filled by effect
            change24h: 0
         };
         
         setCars(prev => [...prev, newCar]);
         setNewCarQuery('');
         setSelectedCarId(newCar.id);
      }
    } catch (error) {
       alert("Could not find that car or rate limit exceeded.");
    } finally {
       setIsAddingCar(false);
    }
  };

  // --- Logic: Find Dealerships & Marketplaces ---
  const handleFindDealerships = async () => {
    const lat = userLocation?.lat || 37.7749;
    const lng = userLocation?.lng || -122.4194;

    setIsFindingDealers(true);
    setDealerships([]);

    // 1. Get Static Marketplaces (Online)
    const onlineMarkets = getMarketplaces(selectedCar.name, selectedCar.category, currencyCode);
    setDealerships(onlineMarkets);

    // 2. Play sound
    const sound = new Audio('https://assets.mixkit.co/active_storage/sfx/2578/2578-preview.mp3'); 
    sound.volume = 0.2;
    sound.play().catch(() => {});

    // 3. Fetch Physical Locations (AI/Maps)
    const physicalDealers = await findDealerships(selectedCar.name, lat, lng);
    
    // 4. Merge results (Physical dealers at bottom)
    setDealerships(prev => [...prev, ...physicalDealers]);
    setIsFindingDealers(false);
  };

  const filteredCars = cars.filter(c => isPremium ? true : c.category !== CarCategory.RACE);

  // Prepare chart data with currency conversion
  const chartData = selectedCar.history.map(p => ({
    ...p,
    price: p.price * currency.rate
  }));

  // Prepare financial data with currency conversion
  const financialData = (COMPANY_FINANCIALS[selectedCar.manufacturer] || []).map(f => ({
    ...f,
    revenue: f.revenue * currency.rate,
    profit: f.profit * currency.rate
  }));

  return (
    <div className="flex h-screen flex-col font-sans bg-trade-bg text-slate-300">
      
      {/* --- HEADER --- */}
      <header className="h-16 border-b border-slate-700 bg-slate-900/50 backdrop-blur-md px-6 flex items-center justify-between shrink-0 z-20">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-gradient-to-tr from-blue-600 to-cyan-400 flex items-center justify-center text-white font-bold text-xl">
            C
          </div>
          <div>
            <h1 className="text-white font-bold tracking-tight">CarStock <span className="text-blue-500">Investing</span></h1>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest font-mono">Real-time Asset Tracker</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          
          {/* Currency Dropdown */}
          <div className="relative group z-30">
            <button className="flex items-center gap-2 bg-slate-800 text-slate-300 px-3 py-1.5 rounded border border-slate-700 text-xs font-bold hover:text-white transition-colors">
              <span>{currency.flag}</span>
              <span>{currency.code}</span>
              <svg className="w-3 h-3 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
            </button>
            <div className="absolute right-0 top-full mt-1 w-28 bg-slate-800 border border-slate-700 rounded shadow-xl overflow-hidden hidden group-hover:block max-h-60 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-600">
              {Object.values(CURRENCIES).map(c => (
                <button 
                  key={c.code}
                  onClick={() => setCurrencyCode(c.code as any)}
                  className={`w-full text-left px-3 py-2 text-xs hover:bg-slate-700 flex items-center gap-2 ${currencyCode === c.code ? 'bg-slate-700/50 text-white' : 'text-slate-400'}`}
                >
                  <span>{c.flag}</span>
                  <span>{c.code}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex bg-slate-800 rounded-lg p-1 border border-slate-700">
            <button 
              onClick={() => setIsPremium(false)}
              className={`px-4 py-1.5 rounded text-xs font-semibold transition-all ${!isPremium ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
            >
              Standard
            </button>
            <button 
              onClick={() => setIsPremium(true)}
              className={`px-4 py-1.5 rounded text-xs font-bold transition-all flex items-center gap-2 ${isPremium ? 'bg-gradient-to-r from-amber-600 to-yellow-500 text-white shadow' : 'text-slate-400 hover:text-white'}`}
            >
              <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
              PRO RACING
            </button>
          </div>
        </div>
      </header>

      {/* --- MAIN LAYOUT --- */}
      <div className="flex flex-1 overflow-hidden">
        
        {/* --- LEFT SIDEBAR: TICKER --- */}
        <aside className="w-72 bg-slate-900 border-r border-slate-700 flex flex-col shrink-0">
          <div className="p-4 border-b border-slate-700">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">Market Watch</h2>
            
            {/* ADD CAR INPUT */}
            <form onSubmit={handleAddCar} className="relative">
              <input 
                type="text" 
                value={newCarQuery}
                onChange={(e) => setNewCarQuery(e.target.value)}
                placeholder="Add car (e.g. BMW M3)"
                className="w-full bg-slate-800 border border-slate-600 rounded px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 pr-8"
                disabled={isAddingCar}
              />
              <button 
                 type="submit" 
                 disabled={isAddingCar || !newCarQuery}
                 className="absolute right-2 top-1.5 text-slate-400 hover:text-white disabled:opacity-50"
              >
                {isAddingCar ? (
                   <div className="w-3 h-3 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <PlusIcon />
                )}
              </button>
            </form>

          </div>
          <div className="flex-1 overflow-y-auto">
            {filteredCars.map(car => (
              <div 
                key={car.id} 
                onClick={() => setSelectedCarId(car.id)}
                className={`p-4 border-b border-slate-800 cursor-pointer transition-colors hover:bg-slate-800/50 ${selectedCarId === car.id ? 'bg-slate-800 border-l-4 border-l-blue-500' : 'border-l-4 border-l-transparent'}`}
              >
                <div className="flex justify-between items-start mb-1">
                  <span className={`font-bold text-sm ${car.category === CarCategory.RACE ? 'text-amber-400' : 'text-white'}`}>{car.name}</span>
                  {car.category === CarCategory.RACE && <LockIcon />}
                </div>
                <div className="flex justify-between items-end">
                   <div className="flex flex-col">
                     <span className="text-[10px] text-slate-500 uppercase">{car.manufacturer}</span>
                   </div>
                   <div className="text-right">
                     <div className="text-white font-mono text-sm">{formatMoney(car.currentPrice)}</div>
                     <div className="text-[10px] text-slate-500 mb-0.5">MSRP: {formatMoney(car.basePrice)}</div>
                     <div className={`text-xs font-mono flex items-center justify-end gap-1 ${car.change24h >= 0 ? 'text-trade-success' : 'text-trade-danger'}`}>
                       {car.change24h >= 0 ? <TrendingUp /> : <TrendingDown />}
                       {Math.abs(car.change24h).toFixed(2)}%
                     </div>
                   </div>
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* --- CENTER: DASHBOARD --- */}
        <main className="flex-1 flex flex-col min-w-0 overflow-y-auto p-6 gap-6 relative">
          
          {/* TOP ROW: HEADER + ACTIONS */}
          <div className="flex flex-wrap justify-between items-end gap-4">
            <div>
              <div className="flex items-center gap-3 mb-1">
                <h2 className="text-3xl font-bold text-white">{selectedCar.name}</h2>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${selectedCar.category === CarCategory.RACE ? 'bg-amber-500/20 text-amber-500' : 'bg-blue-500/20 text-blue-400'}`}>
                  {selectedCar.category} CLASS
                </span>
              </div>
              <p className="text-slate-400 text-sm">Manufacturer: {selectedCar.manufacturer} • Year: {selectedCar.year}</p>
            </div>
            
            <div className="flex gap-2">
              <button 
                onClick={handleFindDealerships}
                disabled={isFindingDealers}
                className="bg-trade-success/10 hover:bg-trade-success hover:text-white text-trade-success border border-trade-success/50 px-6 py-3 rounded-lg font-bold transition-all active:scale-95 shadow-lg shadow-emerald-900/20 flex items-center gap-2"
              >
                {isFindingDealers ? (
                  <>
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div>
                    SCANNING MARKET...
                  </>
                ) : (
                  <>
                    <MapPinIcon />
                    FIND FOR SALE
                  </>
                )}
              </button>
            </div>
          </div>

          {/* CHART AREA */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[400px]">
             <div className="lg:col-span-2 h-full">
                <TradingChart 
                  data={chartData} 
                  color={selectedCar.change24h >= 0 ? '#10b981' : '#ef4444'}
                  currencySymbol={currency.symbol}
                />
             </div>
             
             {/* AI ANALYST PANEL */}
             <div className="lg:col-span-1 h-full flex flex-col">
                <div className="bg-trade-panel border border-slate-700 rounded-lg p-5 h-full flex flex-col relative overflow-hidden">
                   {/* Background Glow */}
                   <div className="absolute top-0 right-0 -mt-10 -mr-10 w-32 h-32 bg-blue-500/10 blur-3xl rounded-full pointer-events-none"></div>

                   <div className="flex justify-between items-center mb-4">
                     <h3 className="text-white font-bold flex items-center gap-2">
                       <span className="text-xl">🤖</span> 
                       AI Analyst
                     </h3>
                     {isAnalyzing && <span className="text-xs text-blue-400 animate-pulse font-mono">PROCESSING...</span>}
                   </div>

                   {analysis ? (
                     <div className="flex-1 flex flex-col gap-4 animate-in fade-in duration-500">
                        <div className="flex justify-between items-center bg-slate-900/50 p-3 rounded border border-slate-700">
                          <span className="text-slate-400 text-xs uppercase font-bold">Signal</span>
                          <span className={`text-xl font-black tracking-wider ${
                            analysis.sentiment === 'BUY' ? 'text-trade-success' : 
                            analysis.sentiment === 'SELL' ? 'text-trade-danger' : 'text-slate-400'
                          }`}>
                            {analysis.sentiment}
                          </span>
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between text-xs text-slate-400">
                            <span>Confidence Model</span>
                            <span>{analysis.confidence}%</span>
                          </div>
                          <div className="w-full bg-slate-700 h-1.5 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-blue-500 transition-all duration-1000" 
                              style={{ width: `${analysis.confidence}%` }}
                            ></div>
                          </div>
                        </div>

                        <div className="bg-slate-800/50 p-3 rounded border border-slate-700/50">
                           <p className="text-xs text-slate-300 leading-relaxed italic">"{analysis.reasoning}"</p>
                        </div>

                        <div className="mt-auto">
                           <span className="text-[10px] text-slate-500 uppercase font-bold">Forecast</span>
                           <p className="text-xs text-slate-400 mt-1">{analysis.forecast}</p>
                        </div>
                     </div>
                   ) : (
                     <div className="flex-1 flex items-center justify-center text-slate-600 text-sm italic">
                       Initializing Neural Net...
                     </div>
                   )}
                </div>
             </div>
          </div>

          {/* BOTTOM ROW: DEALERSHIPS OR FINANCIALS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6">
            
            {/* Fact File Card */}
            <div className="bg-trade-panel border border-slate-700 rounded-lg p-6 flex flex-col gap-4">
               <h3 className="text-slate-200 text-sm font-bold flex items-center gap-2">
                 <span className="text-blue-400">ℹ</span> Vehicle Fact File
               </h3>
               
               {/* Specs Grid */}
               <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="p-3 bg-slate-900/50 rounded border border-slate-800">
                    <div className="text-[10px] text-slate-500 uppercase">Top Speed</div>
                    <div className="text-white font-mono mt-1 text-sm">{analysis?.specs?.topSpeed || (isAnalyzing ? 'Loading...' : '--')}</div>
                  </div>
                  <div className="p-3 bg-slate-900/50 rounded border border-slate-800">
                    <div className="text-[10px] text-slate-500 uppercase">0-60 mph</div>
                    <div className="text-white font-mono mt-1 text-sm">{analysis?.specs?.zeroToSixty || (isAnalyzing ? 'Loading...' : '--')}</div>
                  </div>
                  <div className="p-3 bg-slate-900/50 rounded border border-slate-800">
                    <div className="text-[10px] text-slate-500 uppercase">Horsepower</div>
                    <div className="text-white font-mono mt-1 text-sm">{analysis?.specs?.horsepower || (isAnalyzing ? 'Loading...' : '--')}</div>
                  </div>
                  <div className="p-3 bg-slate-900/50 rounded border border-slate-800">
                    <div className="text-[10px] text-slate-500 uppercase">Engine</div>
                    <div className="text-white font-mono mt-1 text-xs truncate" title={analysis?.specs?.engine}>{analysis?.specs?.engine || (isAnalyzing ? 'Loading...' : '--')}</div>
                  </div>
               </div>

               {/* Fun Fact */}
               <div className="bg-slate-800/50 p-3 rounded border border-slate-700 mt-2">
                  <span className="text-[10px] text-slate-500 uppercase font-bold">Did you know?</span>
                  <p className="text-xs text-slate-300 mt-1 italic leading-relaxed">
                    {analysis?.specs?.funFact || (isAnalyzing ? 'Retrieving vehicle intelligence...' : 'Select a vehicle to view detailed data.')}
                  </p>
               </div>

               {/* Financial Stats */}
               <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-700 mt-auto">
                    <div className="p-2 bg-slate-900/30 rounded">
                        <div className="text-[10px] text-slate-500 uppercase">Base Price (MSRP)</div>
                        <div className="text-white font-mono mt-1 text-sm">{formatMoney(selectedCar.basePrice)}</div>
                    </div>
                    <div className="p-2 bg-slate-900/30 rounded">
                        <div className="text-[10px] text-slate-500 uppercase">Volatility Index</div>
                        <div className={`font-mono mt-1 text-sm ${selectedCar.volatility > 0.1 ? 'text-amber-500' : 'text-blue-400'}`}>
                        {(selectedCar.volatility * 100).toFixed(1)} VIX
                        </div>
                    </div>
               </div>
            </div>

            {/* Dealerships Display (Replaces Financials if results exist) */}
            {dealerships.length > 0 ? (
               <div className="bg-trade-panel rounded-lg border border-slate-700 p-4 h-full flex flex-col animate-in fade-in slide-in-from-bottom-4">
                  <h3 className="text-slate-200 text-sm font-bold mb-4 flex items-center gap-2">
                    <span className="text-trade-success"><MapPinIcon /></span> 
                    Best Places to Buy & Sell {selectedCar.name}
                  </h3>
                  <div className="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-thin scrollbar-thumb-slate-700">
                    {dealerships.map((dealer, idx) => (
                      <a 
                        key={idx} 
                        href={dealer.uri} 
                        target="_blank" 
                        rel="noreferrer"
                        className="block p-3 bg-slate-800/50 border border-slate-700 rounded hover:bg-slate-800 hover:border-blue-500 transition-colors group relative overflow-hidden"
                      >
                         {/* Hover effect highlight */}
                         <div className="absolute inset-0 bg-blue-500/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                         
                         <div className="flex justify-between items-start relative z-10">
                           <div className="flex flex-col">
                             <div className="font-bold text-white group-hover:text-blue-400 flex items-center gap-2">
                                {dealer.name}
                                <span className="text-[10px] text-slate-500 font-normal border border-slate-700 px-1 rounded">EXTERNAL</span>
                             </div>
                             <div className="flex gap-2 mt-1">
                                {dealer.recommendation === 'BUY' && <span className="text-[10px] bg-emerald-500/20 text-emerald-500 px-1.5 rounded font-bold">BEST PRICE (BUY)</span>}
                                {dealer.recommendation === 'SELL' && <span className="text-[10px] bg-red-500/20 text-red-500 px-1.5 rounded font-bold">HIGH DEMAND (SELL)</span>}
                                {dealer.recommendation === 'EXCHANGE' && <span className="text-[10px] bg-blue-500/20 text-blue-500 px-1.5 rounded font-bold">TRUSTED EXCHANGE</span>}
                             </div>
                           </div>
                           <ExternalLinkIcon />
                         </div>
                         <div className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                            <MapPinIcon />
                            {dealer.address}
                         </div>
                      </a>
                    ))}
                  </div>
                  
                  {/* View All Button */}
                  <div className="mt-3 pt-3 border-t border-slate-700">
                     <a 
                        href={`https://www.google.com/maps/search/${encodeURIComponent(selectedCar.name + " dealership")}${userLocation ? `/@${userLocation.lat},${userLocation.lng},11z` : ''}`}
                        target="_blank" 
                        rel="noreferrer"
                        className="flex items-center justify-center gap-2 w-full py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded transition-colors shadow-lg shadow-blue-900/20"
                     >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
                        VIEW ALL RESULTS ON MAP
                     </a>
                  </div>
               </div>
            ) : (
                <CompanyFinancials 
                  data={financialData} 
                  manufacturer={selectedCar.manufacturer}
                  currencySymbol={currency.symbol}
                />
            )}
          </div>
          
        </main>
      </div>
    </div>
  );
}

export default App;
