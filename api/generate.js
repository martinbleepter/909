// api/generate.js
export const maxDuration = 60; 
export const config = { runtime: 'nodejs' };

const REGION = process.env.AWS_REGION || 'us-east-1';
const BEDROCK_API_KEY = process.env.BEDROCK_API_KEY; 
const BEDROCK_ENDPOINT = `https://bedrock-runtime.${REGION}.amazonaws.com`;

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { action, prompt, image, mask } = req.body;

    try {
        const headers = {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${BEDROCK_API_KEY}`
        };

        // --- IMAGE GENERATION & EDITING ---
        if (action === 'image' || action === 'edit' || action === 'inpaint') {
            
            let modelId;
            let requestBody;

            if (action === 'inpaint' && image && mask) {
                // Uses the exact "Stable Image Inpaint" model from your screenshot
                modelId = 'stability.stable-image-inpaint-v1:0';
                requestBody = {
                    prompt: prompt,
                    image: image, // Base64
                    mask: mask    // Base64 (white areas will be edited)
                };
            } 
            else if (action === 'edit' && image) {
                // Uses Stable Diffusion 3.5 for Image-to-Image
                modelId = 'stability.sd3-5-large-v1:0';
                requestBody = {
                    prompt: prompt,
                    mode: "image-to-image",
                    image: image, // Base64
                    strength: 0.6 // How much to change the original (0.0 to 1.0)
                };
            } 
            else {
                // Standard Text-to-Image
                modelId = 'stability.sd3-5-large-v1:0'; 
                requestBody = {
                    prompt: prompt,
                    mode: "text-to-image",
                    aspect_ratio: "1:1" // You can adjust this or make it dynamic
                };
            }

            const response = await fetch(`${BEDROCK_ENDPOINT}/model/${modelId}/invoke`, {
                method: 'POST',
                headers: headers,
                body: JSON.stringify(requestBody)
            });

            if (!response.ok) {
                const errText = await response.text();
                throw new Error(`Bedrock Image Error: ${errText}`);
            }

            const data = await response.json();
            // Bedrock returns Stability images inside an array called 'images'
            return res.status(200).json({ image: data.images[0] });
        }

        // --- VIDEO GENERATION ---
        if (action === 'video') {
            // Video is currently blocked because Nova Reel is dead.
            // We will add Luma Ray 2 support later, but it requires us-west-2.
            return res.status(400).json({ 
                error: "Video is temporarily disabled while we switch models. Nova Reel is retired. Luma Ray 2 requires switching your AWS region to us-west-2." 
            });
        }

        return res.status(400).json({ error: 'Invalid action' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
}
