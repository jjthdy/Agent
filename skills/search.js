export const searchTool = {
  type: 'function',
  function: {
    name: 'web_search',
    description: '当用户需要查询实时信息、新闻、百科知识时使用此工具（例如“查一下Agnes AI的最新动态”）',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: '搜索的关键词' }
      },
      required: ['query']
    }
  }
};

export async function executeSearch(args) {
  try {
    // 替换为你的搜索 API（示例用占位）
    const response = await fetch(`https://api.example.com/search?q=${encodeURIComponent(args.query)}`, {
      headers: { 'Authorization': `Bearer ${process.env.AGNES_API_KEY}` }
    });
    const data = await response.json();
    return { type: 'search', results: data.results.slice(0, 3) };
  } catch (error) {
    return { type: 'search', error: error.message };
  }
}