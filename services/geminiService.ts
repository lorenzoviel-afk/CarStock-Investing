
import { GoogleGenAI, Type } from "@google/genai";
import { Car, CarCategory, Dealership, MarketAnalysisResponse } from "../types";
import { CAR_SPECS_DATA } from "../constants";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });

// --- Simple In-Memory Caches ---
const analysisCache = new Map<string, MarketAnalysisResponse>();
const dealershipCache = new Map<string, Dealership[]>();

export const analyzeCarMarket = async (car: Car): Promise<MarketAnalysisResponse> => {
  // Check cache first
  if (analysisCache.has(car.id)) {
    return analysisCache.get(car.id)!;
  }

  // Check for static specs to save AI usage for facts
  const staticSpecs = CAR_SPECS_DATA[car.name];

  try {
    const prompt = `
      You are a high-frequency trading algorithm expert for the automotive industry.
      Analyze the following vehicle asset:
      Name: ${car.name}
      Manufacturer: ${car.manufacturer}
      Year: ${car.year}
      Current Market Price: $${car.currentPrice.toLocaleString()}
      Category: ${car.category}
      24h Change: ${car.change24h}%

      1. Provide a trading recommendation (BUY, SELL, or HOLD), a confidence score (0-100), a short reasoning (max 2 sentences) mimicking financial jargon, and a brief future forecast.
      ${staticSpecs ? '2. Note: Technical specs are already known, focus on market sentiment.' : '2. ALSO provide a technical Fact File with: Top Speed, 0-60 time, Horsepower, Engine Type, and a one-sentence Fun Fact.'}
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            sentiment: { type: Type.STRING, enum: ['BUY', 'SELL', 'HOLD'] },
            confidence: { type: Type.NUMBER },
            reasoning: { type: Type.STRING },
            forecast: { type: Type.STRING },
            specs: {
                type: Type.OBJECT,
                properties: {
                    topSpeed: { type: Type.STRING },
                    zeroToSixty: { type: Type.STRING },
                    horsepower: { type: Type.STRING },
                    engine: { type: Type.STRING },
                    funFact: { type: Type.STRING }
                },
                required: ['topSpeed', 'zeroToSixty', 'horsepower', 'engine', 'funFact']
            }
          },
          required: ['sentiment', 'confidence', 'reasoning', 'forecast', 'specs']
        }
      }
    });

    const json = JSON.parse(response.text || '{}');
    let result = json as MarketAnalysisResponse;
    
    // Inject static specs if available (Overwrites AI hallucination or fills missing data)
    if (staticSpecs) {
        result = {
            ...result,
            specs: staticSpecs
        };
    }
    
    // Save to cache
    analysisCache.set(car.id, result);
    return result;

  } catch (error: any) {
    console.error("Gemini Analysis Failed", error);
    
    // Default fallback specs
    const fallbackSpecs = staticSpecs || {
        topSpeed: "N/A",
        zeroToSixty: "N/A",
        horsepower: "N/A",
        engine: "N/A",
        funFact: "Technical data unavailable."
    };

    // Specific handling for Quota Exceeded
    if (error.status === 429 || error.code === 429 || (error.message && error.message.includes('quota'))) {
      return {
        sentiment: 'HOLD',
        confidence: 50,
        reasoning: "Market analysis quota limit reached. displaying neutral stance while connection re-establishes.",
        forecast: "Data stream interrupted. Please try again later.",
        specs: { ...fallbackSpecs, funFact: staticSpecs ? staticSpecs.funFact : "Data stream limit reached. Please try again shortly." }
      };
    }

    return {
      sentiment: 'HOLD',
      confidence: 50,
      reasoning: "Market volatility detected. Unable to establish secure connection to prediction engine.",
      forecast: "Neutral outlook until further data acquisition.",
      specs: fallbackSpecs
    };
  }
};

export const generateCarData = async (carName: string): Promise<Partial<Car>> => {
  try {
    const prompt = `
      Generate realistic market data for a car matching the query: "${carName}".
      Return a JSON object with:
      - name: Formal model name
      - manufacturer: Brand
      - year: Most iconic or recent year for this model
      - basePrice: Estimated current market value in USD (number)
      - category: 'Consumer', 'Race', or 'Classic'
      - volatility: A number between 0.01 (stable) and 0.15 (highly volatile) based on the car type.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
            type: Type.OBJECT,
            properties: {
                name: { type: Type.STRING },
                manufacturer: { type: Type.STRING },
                year: { type: Type.NUMBER },
                basePrice: { type: Type.NUMBER },
                category: { type: Type.STRING, enum: ['Consumer', 'Race', 'Classic'] },
                volatility: { type: Type.NUMBER }
            },
            required: ['name', 'manufacturer', 'year', 'basePrice', 'category', 'volatility']
        }
      }
    });

    const json = JSON.parse(response.text || '{}');
    return json as Partial<Car>;
  } catch (error) {
    console.error("Failed to generate car data", error);
    throw new Error("Could not fetch car data");
  }
}

export const findDealerships = async (carName: string, lat?: number, lng?: number): Promise<Dealership[]> => {
  const cacheKey = `${carName}-${lat}-${lng}`;
  if (dealershipCache.has(cacheKey)) {
    return dealershipCache.get(cacheKey)!;
  }

  try {
    const locationConfig = (lat && lng) ? {
      retrievalConfig: {
        latLng: {
          latitude: lat,
          longitude: lng
        }
      }
    } : undefined;

    // Updated prompt to look for both buying and selling venues
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Find the highest rated car dealerships and authorized buying centers near me for the ${carName}.`,
      config: {
        tools: [{googleMaps: {}}],
        toolConfig: locationConfig,
      },
    });

    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    let results: Dealership[] = [];

    if (chunks) {
      results = chunks
        .filter((c: any) => c.web?.uri || (c.web?.title && c.web?.uri))
        .map((c: any, index: number) => ({
            name: c.web?.title || "Dealership",
            address: "View on Map",
            uri: c.web?.uri,
            // Assign recommendation type to simulate a trading venue analysis
            recommendation: index % 3 === 0 ? 'EXCHANGE' : (index % 2 === 0 ? 'SELL' : 'BUY')
        })).slice(0, 5);
    }
    
    if (results.length > 0) {
      dealershipCache.set(cacheKey, results);
    }
    
    return results;

  } catch (error: any) {
    console.error("Dealership search failed", error);

    // Fallback if quota exceeded
    if (error.status === 429 || error.code === 429 || (error.message && error.message.includes('quota'))) {
      const fallbackUrl = `https://www.google.com/maps/search/${encodeURIComponent(carName + " dealership")}`;
      return [{
        name: "Find on Google Maps",
        address: "Quota exceeded - Click to search manually",
        uri: fallbackUrl,
        recommendation: 'EXCHANGE'
      }];
    }

    return [];
  }
}
