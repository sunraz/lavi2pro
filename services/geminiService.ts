import { GoogleGenAI, Type } from "@google/genai";
import { TransactionType, Category } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
    console.warn("API_KEY environment variable not set. Gemini API calls will fail.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY! });

export const parseTransactionText = async (text: string, type: TransactionType, categories: Category[]) => {
    const model = 'gemini-2.5-flash';
    
    const categoryNames = categories.map(c => c.name);

    const responseSchema = {
        type: Type.OBJECT,
        properties: {
            amount: { type: Type.NUMBER, description: "The numeric amount of the transaction." },
            currency: { type: Type.STRING, description: "The 3-letter ISO currency code (e.g., ILS, USD)." },
            description: { type: Type.STRING, description: "A brief description of the transaction (e.g., 'coffee and a sandwich')." },
            category: { 
                type: Type.STRING, 
                description: "The most appropriate category for the transaction. Choose from the provided list if possible, or create a logical new one if the user specifies it.",
                enum: categoryNames,
            },
            entityName: { type: Type.STRING, description: "The name of the supplier (for expenses) or source (for income)." },
        },
        required: ["amount", "currency", "description", "category", "entityName"]
    };

    const prompt = `
        You are an expert financial assistant. Parse the following user input, which describes a financial transaction, and extract the details into the specified JSON format.
        The transaction type is: ${type}.
        If the transaction type is '${TransactionType.EXPENSE}', the 'entityName' field should represent the supplier or store.
        If the transaction type is '${TransactionType.INCOME}', the 'entityName' field should represent the source of the income.
        
        Use one of the existing category names from the schema's enum list if it's a good match. 
        However, if the user explicitly names a category that is not in the list, use the category name they provided. For example, if the user says "...category 'car maintenance'", use "car maintenance" as the category.
        If no category is mentioned, infer the most logical one from the description.
        If currency is not specified, assume 'ILS'.

        User input: "${text}"
    `;

    try {
        const response = await ai.models.generateContent({
            model: model,
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: responseSchema,
            },
        });

        const jsonString = response.text.trim();
        const parsedData = JSON.parse(jsonString);

        return {
            amount: parsedData.amount,
            currency: parsedData.currency.toUpperCase(),
            description: parsedData.description,
            categoryName: parsedData.category, // Return the name, let the frontend find/create the category object
            ...(type === TransactionType.EXPENSE ? { supplier: parsedData.entityName } : { source: parsedData.entityName }),
            type: type
        };

    } catch (error) {
        console.error("Error parsing transaction with Gemini:", error);
        throw new Error("Failed to parse transaction. Please check your input and try again.");
    }
};