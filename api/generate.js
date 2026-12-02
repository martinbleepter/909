// api/generate.js
export const maxDuration = 60; 
export const config = { runtime: 'nodejs' };

// Hardcode to us-west-2 for the Ultra model
const REGION = 'us-west-2'; 
const BEDROCK_API_KEY = process.env.BEDROCK_API_KEY; 
const BEDROCK_ENDPOINT = `https://bedrock-runtime.${REGION}.amazonaws.com`;

function cleanBase64(str) {
    if (!str) return str;
    return str.includes(',') ? str.split(',')[1] : str;
}

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { action, prompt, image } = req.body;
    const cleanImage = cleanBase64(image);

    try {
        const headers = {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${BEDROCK_API_KEY}`
        };

        if (action === 'image' || action === 'edit') {
            
            // Exact model from your screenshot
            const modelId = 'stability.stable-image-ultra-v1:1'; 
            
            // Standard HTTP payload (No CLI flags)
            let requestBody = {
                prompt: prompt,
                mode: "text-to-image",
                aspect_ratio: "1:1",
                output_format: "png" // Correct format for HTTP, not "raw-in-base64-out"
            };

            if (action === 'edit' && cleanImage) {
                requestBody.mode = "image-to-image";
                requestBody.image = cleanImage;
                requestBody.strength = 0.6; 
            }

            const response = await fetch(`${BEDROCK_ENDPOINT}/model/${modelId}/invoke`, {
                method: 'POST',
                headers: headers,
                body: JSON.stringify(requestBody)
            });

            if (!response.ok) {
                const errText = await response.text();
                console.error("AWS Error:", errText);
                throw new Error(`Bedrock Error: ${errText}`);
            }

            const data = await response.json();
            return res.status(200).json({ image: data.images[0] });
        }

        return res.status(400).json({ error: 'Invalid action' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
}
