// api/generate.js
export const maxDuration = 60;
export const config = { runtime: 'nodejs' };

const NVIDIA_API_KEY = process.env.NVIDIA_API_KEY;
const NVIDIA_URL = 'https://ai.api.nvidia.com/v1/genai/black-forest-labs/flux-3-image-klein';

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

        // STRICT WHITELIST: Only send parameters that NVIDIA supports
        let requestBody = {
            prompt: prompt,
            width: 1024,
            height: 1024,
            steps: 50,       // Default from NVIDIA docs
            cfg_scale: 3.5,  // Default from NVIDIA docs
            samples: 1
        };

        // Add image only if action is edit (Note: Hosted API may only support predefined example images)
        if (action === 'edit' && image) {
            requestBody.image = [image]; 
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
        
        // Extract image from NVIDIA's response format
        if (data.artifacts && data.artifacts[0] && data.artifacts[0].base64) {
            return res.status(200).json({ image: data.artifacts[0].base64 });
        } else {
            console.error("Unexpected response format:", data);
            throw new Error("Unexpected response format from NVIDIA NIM");
        }

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
}
