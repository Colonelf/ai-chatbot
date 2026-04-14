'use client'

import { useState, useRef, useEffect } from 'react'
import ReactMarkdown from 'react-markdown'
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter'
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism'
import styles from './page.module.css'
export default function ChatPage() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)

  // 发送消息（带上下文）
  const sendMessage = async (text = input.trim()) => {
    if (!text || loading) return
    const newUserMsg = { role: 'user', content: text }
    const newMessages = [...messages, newUserMsg]
    setMessages(newMessages)
    setInput('')
    setLoading(true)

    // 先插空消息
    setMessages(prev => [...prev, { role: 'bot', content: '' }])
    
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          // 把历史一起发给AI → 实现上下文
          messages: newMessages
        }),
      })

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let fullText = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const jsonStr = line.slice(6).trim()
          if (jsonStr === '[DONE]') continue

          try {
            const data = JSON.parse(jsonStr)
            const content = data.choices?.[0]?.delta?.content || ''
            if (content) {
              fullText += content
              setMessages(prev => {
                const cp = [...prev]
                cp[cp.length - 1].content = fullText
                return cp
              })
            }
          } catch { }
        }
      }
    } catch (err) {
      setMessages(prev => [...prev, { role: 'bot', content: '请求失败' }])
    }

    setLoading(false)
  }

  // 重新生成最后一条
  const handleRegenerate = () => {
    const lastUserMsg = [...messages].reverse().find(m => m.role === 'user')
    if (lastUserMsg) {
      setMessages(prev => prev.slice(0, -1))
      sendMessage(lastUserMsg.content)
    }
  }

  // 复制文本
  const copyToClip = (text) => {
    navigator.clipboard.writeText(text)
    alert('已复制')
  }

  // 清空对话
  const clearAll = () => {
    if (confirm('确定清空？')) setMessages([])
  }

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  return (
    <main className={styles.page}>
      <div className={styles.header}>
        <h2 className={styles.title}>AI 聊天</h2>
        {messages.length > 0 && (
          <button onClick={clearAll} className={styles.clearBtn}>
            清空对话
          </button>
        )}
      </div>

      <div className={styles.messageList}>
        {messages.map((msg, idx) => (
          <div key={idx} className={styles.messageItem}>
            <div
              className={
                msg.role === 'user'
                  ? styles.userBubble
                  : styles.assistantBubble
              }
            >
              <ReactMarkdown
                components={{
                  code({ inline, className, children }) {
                    const m = /language-(\w+)/.exec(className || '')
                    return !inline && m ? (
                      <SyntaxHighlighter
                        style={vscDarkPlus}
                        language={m[1]}
                        PreTag="div"
                        className={styles.codeBlock}
                      >
                        {String(children).replace(/\n$/, '')}
                      </SyntaxHighlighter>
                    ) : (
                      <code className={styles.inlineCode}>{children}</code>
                    )
                  }
                }}
              >
                {msg.content}
              </ReactMarkdown>

              {msg.role === 'bot' && msg.content && (
                <button
                  onClick={() => copyToClip(msg.content)}
                  className={styles.copyBtn}
                >
                  📋
                </button>
              )}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {messages.length > 0 && !loading && (
        <div className={styles.regenerateBox}>
          <button onClick={handleRegenerate} className={styles.regenerateBtn}>
            🔄 重新生成
          </button>
        </div>
      )}

      <div className={styles.inputBar}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
          placeholder="输入问题..."
          disabled={loading}
          className={styles.input}
        />
        <button
          onClick={() => sendMessage()}
          disabled={loading}
          className={styles.sendBtn}
        >
          {loading ? '思考中...':'发送'}
        </button>
      </div>
    </main>
  )
}