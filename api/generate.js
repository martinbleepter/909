// api/generate.js
export const maxDuration = 60;
export const config = { runtime: 'nodejs' };

const NVIDIA_API_KEY = process.env.NVIDIA_API_KEY;
// Correct model-specific endpoint for Klein 4B
const NVIDIA_URL = 'https://ai.api.nvidia.com/v1/genai/black-forest-labs/flux.2-klein-4b';

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { action, prompt, image } = req.body;

    if (!prompt) return res.status(400).json({ error: 'Prompt is required' });

    try {
        const headers = {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${NVIDIA_API_KEY}`,
            'Accept': 'application/json'
        };

        // Build the payload
        let requestBody = {
            prompt: prompt,
            seed: 0,
            steps: 4 // Klein uses 4 steps by default
        };

        // If editing, add the image (Klein accepts it directly)
        if (action === 'edit' && image) {
            requestBody.image = image; // Base64 string
        }

        const response = await fetch(NVIDIA_URL, {
            method: 'POST',
            headers: headers,
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            const errText = await response.text();
            console.error("NVIDIA NIM Error Details:", errText);
            throw new Error(`NVIDIA NIM Error: ${errText}`);
        }

        const data = await response.json();
        
        // CRITICAL: NVIDIA NIM returns the image inside data.artifacts[0].base64
        if (data.artifacts && data.artifacts[0] && data.artifacts[0].base64) {
            return res.status(200).json({ image: data.artifacts[0].base64 });
        } else {
            throw new Error("Unexpected response format from NVIDIA NIM");
        }

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
}
