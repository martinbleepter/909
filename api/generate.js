// api/generate.js
export const maxDuration = 60; 
export const config = { runtime: 'nodejs' };

const REGION = process.env.AWS_REGION || 'us-east-1';
const BEDROCK_API_KEY = process.env.BEDROCK_API_KEY; 
const BEDROCK_ENDPOINT = `https://bedrock-runtime.${REGION}.amazonaws.com`;

// Helper to strip the "data:image/jpeg;base64," prefix if present
function cleanBase64(str) {
    if (!str) return str;
    return str.includes(',') ? str.split(',')[1] : str;
}

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { action, prompt, image, mask } = req.body;
    
    // Clean the base64 strings before sending to AWS
    const cleanImage = cleanBase64(image);
    const cleanMask = cleanBase64(mask);

    try {
        const headers = {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${BEDROCK_API_KEY}`
        };

        if (action === 'image' || action === 'edit' || action === 'inpaint') {
            
            let modelId;
            let requestBody;

            if (action === 'inpaint' && cleanImage && cleanMask) {
                modelId = 'stability.stable-image-inpaint-v1:0';
                requestBody = {
                    prompt: prompt,
                    image: cleanImage,
                    mask: cleanMask,
                    output_format: "png" // Required by stability
                };
            } 
            else if (action === 'edit' && cleanImage) {
                // Image-to-Image
                modelId = 'stability.sd3-5-large-v1:0';
                requestBody = {
                    prompt: prompt,
                    mode: "image-to-image",
                    image: cleanImage,
                    strength: 0.6,
                    output_format: "png"
                };
            } 
            else {
                // Text-to-Image (Uses Core model for faster generation)
                modelId = 'stability.stable-image-core-v1:1'; 
                requestBody = {
                    prompt: prompt,
                    mode: "text-to-image",
                    aspect_ratio: "1:1",
                    output_format: "png"
                };
            }

            const response = await fetch(`${BEDROCK_ENDPOINT}/model/${modelId}/invoke`, {
                method: 'POST',
                headers: headers,
                body: JSON.stringify(requestBody)
            });

            if (!response.ok) {
                const errText = await response.text();
                // This will log the EXACT error from AWS in your Vercel console
                console.error("AWS Bedrock Error Details:", errText);
                throw new Error(`Bedrock Error: ${errText}`);
            }

            const data = await response.json();
            // Return the clean base64 back to the frontend
            return res.status(200).json({ image: data.images[0] });
        }

        return res.status(400).json({ error: 'Invalid action' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
}
