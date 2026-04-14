export async function POST(request) {
  //  模拟大模型返回的数据流
  // const stream = new ReadableStream({
  //   async start(controller) {
  //     const reply = `你好！我是 AI 机器人，你说：“${message}”。这是 Next.js 流式输出效果！`

  //     // 逐字推送
  //     for (let char of reply) {
  //       controller.enqueue(new TextEncoder().encode(char))
  //       await new Promise(r => setTimeout(r, 30)) // 打字延迟
  //     }
  //     controller.close()
  //   }
  // })
  try {
    const { messages } = await request.json()
     const formattedMessages = messages.map(msg => ({
      role: msg.role === 'bot' ? 'assistant' : 'user',
      content: msg.content
    }));
     // 从环境变量读取
    const API_KEY = process.env.API_KEY;
    const MODEL_ID = process.env.MODEL_ID;
   const res = await fetch(
      "https://ark.cn-beijing.volces.com/api/v3/chat/completions",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: MODEL_ID,
          messages: formattedMessages,
          stream: true,
        }),
      }
    );
console.log(res.body);

  return new Response(res.body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8'
    }
  })
  } catch (error) {
    return new Response("服务异常", { status: 500 });
  }
  
}