// api/generate.js
export const maxDuration = 60;
export const config = { runtime: 'nodejs' };

const NVIDIA_API_KEY = process.env.NVIDIA_API_KEY;
const NVIDIA_ENDPOINT = 'https://ai.api.nvidia.com/v1/genai';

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

        let url, requestBody;

        if (action === 'edit' && image) {
            // Image-to-Image Editing Endpoint
            url = `${NVIDIA_ENDPOINT}/images/edits`;
            requestBody = {
                model: "black-forest-labs/flux.1-dev", // Or "black-forest-labs/flux.2-klein-4b"
                prompt: prompt,
                image: image, // NVIDIA accepts the data URI string directly
                n: 1,
                response_format: "b64_json"
            };
        } else {
            // Text-to-Image Generation Endpoint
            url = `${NVIDIA_ENDPOINT}/images/generations`;
            requestBody = {
                model: "black-forest-labs/flux.1-dev", // Or "stabilityai/stable-diffusion-3.5-large"
                prompt: prompt,
                n: 1,
                response_format: "b64_json",
                seed: 0 // 0 means a new random image each time
            };
        }

        const response = await fetch(url, {
            method: 'POST',
            headers: headers,
            body: JSON.stringify(requestBody)
        });

        if (!response.ok) {
            const errText = await response.text();
            console.error("NVIDIA NIM Error:", errText);
            throw new Error(`NVIDIA NIM Error: ${errText}`);
        }

        const data = await response.json();
        
        // NVIDIA returns the image in data[0].b64_json
        if (data.data && data.data[0] && data.data[0].b64_json) {
            return res.status(200).json({ image: data.data[0].b64_json });
        } else {
            throw new Error("Unexpected response format from NVIDIA NIM");
        }

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
                                         }
