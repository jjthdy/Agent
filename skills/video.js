export const videoTool = {
  type: 'function',
  function: {
    name: 'generate_video',
    description: '当用户需要生成视频、动画、运动画面时使用此工具（例如“生成视频：海浪拍打礁石”）',
    parameters: {
      type: 'object',
      properties: {
        prompt: { type: 'string', description: '对需要生成视频画面的详细描述' }
      },
      required: ['prompt']
    }
  }
};

export async function executeVideo(args) {
  try {
    const createResponse = await fetch('https://apihub.agnes-ai.com/v1/videos', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.AGNES_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: 'agnes-video-v2.0',
        prompt: args.prompt,
        width: 1024,
        height: 576,
        num_frames: 81,
        frame_rate: 24
      })
    });
    const { id: taskId } = await createResponse.json();
    let result;
    while (true) {
      await new Promise(r => setTimeout(r, 5000));
      const checkResponse = await fetch(`https://apihub.agnes-ai.com/v1/videos/${taskId}`, {
        headers: { 'Authorization': `Bearer ${process.env.AGNES_API_KEY}` }
      });
      result = await checkResponse.json();
      if (result.status === 'completed') break;
      if (result.status === 'failed') throw new Error('视频渲染失败');
    }
    return { type: 'video', url: result.video_url };
  } catch (error) {
    return { type: 'video', error: error.message };
  }
}