// api/generate.js
export const maxDuration = 60; 
export const config = { runtime: 'nodejs' };

// Use environment variables for region and API key
const REGION = process.env.AWS_REGION || 'us-east-1';
const BEDROCK_API_KEY = process.env.BEDROCK_API_KEY; 
const BEDROCK_ENDPOINT = `https://bedrock-runtime.${REGION}.amazonaws.com`;

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const { action, prompt, image, mask, width, height } = req.body;

    try {
        // Use the Bearer token for authentication
        const headers = {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${BEDROCK_API_KEY}`
        };

        // --- IMAGE GENERATION & EDITING (Stability AI) ---
        if (action === 'image' || action === 'edit' || action === 'inpaint') {
            
            let modelId, requestBody;

            if (action === 'inpaint' && image && mask) {
                // Inpainting with mask (Stability AI Image Services)
                modelId = 'stability.stable-image-core-v1:0'; // Or 'stability.stable-diffusion-3-5-large-v1:0'
                requestBody = {
                    taskType: "INPAINTING",
                    inpaintingParams: {
                        image: image, // Base64
                        mask: mask,   // Base64
                        text: prompt
                    }
                };
            } else if (action === 'edit' && image) {
                // Image-to-Image editing (Stability AI)
                modelId = 'stability.stable-image-core-v1:0';
                requestBody = {
                    taskType: "IMAGE_TO_IMAGE",
                    imageToImageParams: {
                        image: image,
                        text: prompt
                    }
                };
            } else {
                // Text-to-Image (Stability AI)
                modelId = 'stability.stable-image-core-v1:0'; 
                requestBody = {
                    taskType: "TEXT_IMAGE",
                    textToImageParams: {
                        text: prompt
                    },
                    imageGenerationConfig: {
                        width: parseInt(width) || 1024,
                        height: parseInt(height) || 1024
                    }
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
            // Stability AI returns images in an array of base64 strings
            return res.status(200).json({ image: data.images[0] });
        }

        // --- VIDEO GENERATION (Async via Nova Reel / Luma) ---
        if (action === 'video') {
            // Video generation on Bedrock uses an async invocation API
            const modelId = 'amazon.nova-reel-v1:1'; // Requires S3 bucket configured in IAM
            const requestBody = {
                taskType: "TEXT_VIDEO",
                textToVideoParams: {
                    text: prompt
                },
                videoGenerationConfig: {
                    durationSeconds: 6,
                    fps: 24,
                    dimension: "1280x720"
                }
            };

            const response = await fetch(`${BEDROCK_ENDPOINT}/async-invoke`, {
                method: 'POST',
                headers: headers,
                body: JSON.stringify({
                    modelId: modelId,
                    modelInput: requestBody,
                    outputDataConfig: {
                        s3OutputDataConfig: {
                            s3Uri: `s3://${process.env.S3_BUCKET_NAME}/videos/`
                        }
                    }
                })
            });

            if (!response.ok) {
                const errText = await response.text();
                throw new Error(`Bedrock Video Error: ${errText}`);
            }

            const data = await response.json();
            // Return the invocation ARN so the frontend can poll for status
            return res.status(200).json({ 
                status: 'pending', 
                invocationArn: data.invocationArn 
            });
        }

        return res.status(400).json({ error: 'Invalid action' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
}
