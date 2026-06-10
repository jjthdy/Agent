export const imageTool = {
  type: 'function',
  function: {
    name: 'generate_image',
    description: '当用户需要生成图片、画图、创作图像时使用此工具（例如“画一张赛博朋克城市”）',
    parameters: {
      type: 'object',
      properties: {
        prompt: { type: 'string', description: '对需要生成图像的详细描述' }
      },
      required: ['prompt']
    }
  }
};

export async function executeImage(args) {
  try {
    const response = await fetch('https://apihub.agnes-ai.com/v1/images/generations', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.AGNES_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'agnes-image-2.1-flash',
        prompt: args.prompt,
        size: '1024x1024'
      })
    });
    const data = await response.json();
    return { type: 'image', url: data.data[0].url };
  } catch (error) {
    return { type: 'image', error: error.message };
  }
}