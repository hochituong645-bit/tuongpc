'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import Image from 'next/image';

interface Message {
  id: string;
  role: 'user' | 'bot';
  text: string;
  type?: string;
  products?: Array<{ id: string; ten: string; gia: number; anh: string | null; thuong_hieu: string }>;
  time: string;
}

const QUICK_REPLIES = [
  'Laptop dưới 15 triệu',
  'Tư vấn PC Gaming',
  'Máy tính văn phòng',
  'Màn hình đồ họa',
  'Gặp nhân viên tư vấn',
  'Đơn hàng của tôi',
];

const fmt = (n: number) => n.toLocaleString('vi-VN') + 'đ';
const FAB_SIZE = 56;

//  Typing dots 
function TypingDots() {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
      {[0, 1, 2].map(i => (
        <span key={i} style={{
          width: 7, height: 7, borderRadius: '50%',
          background: 'rgb(129,140,248)',
          display: 'inline-block',
          animation: `cwBounce 1.2s ease-in-out ${i * 0.2}s infinite`,
        }} />
      ))}
    </div>
  );
}

//  Main Component 
export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '0',
      role: 'bot',
      text: 'Xin chào! Tôi là TechBot - Trợ lý tư vấn của Tường PC Solutions.\n\nTôi có thể hỗ trợ bạn tìm kiếm sản phẩm, tư vấn cấu hình PC/Laptop theo ngân sách hoặc kết nối trực tiếp với nhân viên qua Hotline/Zalo: 0917607326.',
      time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [hasNew, setHasNew] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  //  FAB draggable state 
  const [fabPos, setFabPos] = useState({ x: 0, y: 0 });
  const [mounted, setMounted] = useState(false);
  const dragging = useRef(false);
  const moved = useRef(false);
  const dragStart = useRef({ mx: 0, my: 0, bx: 0, by: 0 });

  useEffect(() => {
    setFabPos({
      x: window.innerWidth - FAB_SIZE - 20,
      y: window.innerHeight - FAB_SIZE - 24,
    });
    setMounted(true);
  }, []);

  const clampPos = useCallback((x: number, y: number) => ({
    x: Math.max(8, Math.min(x, window.innerWidth - FAB_SIZE - 8)),
    y: Math.max(8, Math.min(y, window.innerHeight - FAB_SIZE - 8)),
  }), []);

  // Mouse drag
  const onFabMouseDown = (e: React.MouseEvent) => {
    dragging.current = true;
    moved.current = false;
    dragStart.current = { mx: e.clientX, my: e.clientY, bx: fabPos.x, by: fabPos.y };
    e.preventDefault();
  };

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!dragging.current) return;
      const dx = e.clientX - dragStart.current.mx;
      const dy = e.clientY - dragStart.current.my;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved.current = true;
      setFabPos(clampPos(dragStart.current.bx + dx, dragStart.current.by + dy));
    };
    const onUp = () => { dragging.current = false; };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [clampPos]);

  // Touch drag
  const onFabTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    dragging.current = true;
    moved.current = false;
    dragStart.current = { mx: t.clientX, my: t.clientY, bx: fabPos.x, by: fabPos.y };
  };

  useEffect(() => {
    const onMove = (e: TouchEvent) => {
      if (!dragging.current) return;
      const t = e.touches[0];
      const dx = t.clientX - dragStart.current.mx;
      const dy = t.clientY - dragStart.current.my;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved.current = true;
      setFabPos(clampPos(dragStart.current.bx + dx, dragStart.current.by + dy));
    };
    const onUp = () => { dragging.current = false; };
    window.addEventListener('touchmove', onMove, { passive: true });
    window.addEventListener('touchend', onUp);
    return () => {
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onUp);
    };
  }, [clampPos]);

  const onFabClick = () => {
    if (moved.current) return; // ignore click after drag
    setOpen(p => !p);
  };

  //  Scroll on new message 
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  //  New message badge + focus input 
  useEffect(() => {
    if (!open && messages.length > 1) setHasNew(true);
    if (open) {
      setHasNew(false);
      setTimeout(() => inputRef.current?.focus(), 350);
    }
  }, [messages, open]);

  //  Send message 
  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return;
    const time = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    setMessages(p => [...p, { id: Date.now().toString(), role: 'user', text: text.trim(), time }]);
    setInput('');
    setLoading(true);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch('/api/chatbot/message', {
        method: 'POST',
        headers,
        body: JSON.stringify({ message: text.trim(), session_id: sessionId }),
      });
      const data = await res.json();
      if (data.success) {
        setSessionId(data.session_id);
        setMessages(p => [...p, {
          id: data.response.id || Date.now().toString(),
          role: 'bot',
          text: data.response.message,
          type: data.response.type,
          products: data.response.products,
          time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        }]);
      }
    } catch {
      setMessages(p => [...p, {
        id: Date.now().toString(), role: 'bot',
        text: '️ Xin lỗi, tôi đang gặp sự cố. Vui lòng thử lại sau!',
        time: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      }]);
    } finally {
      setLoading(false);
    }
  };

  //  Chat window position (auto relative to FAB / mobile responsive) 
  const getChatStyle = (): React.CSSProperties => {
    if (!mounted) return { left: 0, top: 0, width: 380, height: 600 };
    const W = window.innerWidth;
    const H = window.innerHeight;

    // Mobile / Tablet screens (e.g. Android devices <= 640px)
    if (W <= 640) {
      return {
        left: 8,
        right: 8,
        bottom: 8,
        width: Math.min(420, W - 16),
        height: Math.min(580, H - 24),
        maxHeight: 'calc(100dvh - 24px)',
        margin: '0 auto',
      };
    }

    const CHAT_W = Math.min(390, W - 32);
    const CHAT_H = Math.min(640, H - 80);
    const GAP = 12;

    let left = fabPos.x;
    let top = fabPos.y - CHAT_H - GAP;

    // Show below FAB if no room above
    if (top < 8) top = fabPos.y + FAB_SIZE + GAP;
    // Stay within right edge
    if (left + CHAT_W > W - 16) left = W - CHAT_W - 16;
    // Stay within left edge
    if (left < 16) left = 16;
    // Stay within bottom
    if (top + CHAT_H > H - 16) top = H - CHAT_H - 16;

    return { left, top, width: CHAT_W, height: CHAT_H };
  };

  return (
    <>
      <style>{`
        @keyframes cwBounce {
          0%,80%,100% { transform: translateY(0); }
          40%          { transform: translateY(-7px); }
        }
        @keyframes cwSlideIn {
          from { opacity: 0; transform: scale(0.86) translateY(16px); }
          to   { opacity: 1; transform: scale(1)    translateY(0); }
        }
        @keyframes cwFabPulse {
          0%,100% { box-shadow: 0 8px 28px rgba(37,99,235,0.5), 0 0 0 0 rgba(37,99,235,0.3); }
          50%     { box-shadow: 0 8px 32px rgba(37,99,235,0.6), 0 0 0 8px rgba(37,99,235,0); }
        }
        @keyframes cwBadgePop {
          0%,100% { transform: scale(1); }
          50%     { transform: scale(1.3); }
        }

        /*  Chat window  */
        .cw-window {
          position: fixed;
          z-index: 9999;
          display: flex;
          flex-direction: column;
          background: #0d1525;
          border: 1px solid rgba(129,140,248,0.18);
          border-radius: 24px;
          overflow: hidden;
          box-shadow:
            0 48px 120px rgba(0,0,0,0.7),
            0 0 0 1px rgba(129,140,248,0.08),
            inset 0 1px 0 rgba(255,255,255,0.04);
          animation: cwSlideIn 0.3s cubic-bezier(0.22,1,0.36,1) forwards;
        }

        /*  Header  */
        .cw-header {
          flex-shrink: 0;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px 16px;
          background: linear-gradient(135deg, #4338ca 0%, #6d28d9 100%);
          position: relative;
          overflow: hidden;
        }
        .cw-header::before {
          content: '';
          position: absolute;
          top: 0; left: 0; right: 0; height: 50%;
          background: linear-gradient(rgba(255,255,255,0.1), transparent);
          pointer-events: none;
        }
        .cw-avatar {
          width: 40px; height: 40px;
          border-radius: 50%;
          background: rgba(255,255,255,0.15);
          border: 2px solid rgba(255,255,255,0.25);
          display: flex; align-items: center; justify-content: center;
          font-size: 20px;
          flex-shrink: 0;
        }
        .cw-status-dot {
          width: 8px; height: 8px;
          border-radius: 50%;
          background: #4ade80;
          box-shadow: 0 0 6px #4ade80;
          animation: cwBadgePop 2s ease-in-out infinite;
          flex-shrink: 0;
        }
        .cw-header-close {
          width: 30px; height: 30px;
          border-radius: 50%;
          border: none;
          background: rgba(255,255,255,0.12);
          color: white;
          cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          margin-left: auto;
          flex-shrink: 0;
          transition: background 0.18s;
        }
        .cw-header-close:hover { background: rgba(255,255,255,0.25); }

        /*  Messages  */
        .cw-messages {
          flex: 1;
          overflow-y: auto;
          padding: 16px;
          display: flex;
          flex-direction: column;
          gap: 14px;
          overscroll-behavior: contain;
        }
        .cw-messages::-webkit-scrollbar { width: 4px; }
        .cw-messages::-webkit-scrollbar-track { background: transparent; }
        .cw-messages::-webkit-scrollbar-thumb { background: rgba(129,140,248,0.2); border-radius: 2px; }

        .cw-row      { display: flex; align-items: flex-end; gap: 8px; width: 100%; }
        .cw-row.user { justify-content: flex-end; }
        .cw-row.bot  { justify-content: flex-start; }

        .cw-msg-wrapper {
          display: flex;
          flex-direction: column;
          max-width: 84%;
          min-width: 0;
        }
        .cw-row.user .cw-msg-wrapper { align-items: flex-end; }
        .cw-row.bot .cw-msg-wrapper  { align-items: flex-start; }

        .cw-bot-avatar {
          width: 28px; height: 28px;
          border-radius: 50%;
          background: rgba(99,102,241,0.18);
          border: 1px solid rgba(129,140,248,0.25);
          display: flex; align-items: center; justify-content: center;
          font-size: 13px;
          flex-shrink: 0;
        }
        .cw-bubble {
          display: inline-block;
          width: fit-content;
          max-width: 100%;
          font-size: 13.5px;
          line-height: 1.55;
          padding: 10px 14px;
          border-radius: 18px;
          white-space: pre-wrap;
          word-break: break-word;
        }
        .cw-bubble.bot {
          background: #1a2540;
          border: 1px solid rgba(255,255,255,0.06);
          color: #cbd5e1;
          border-bottom-left-radius: 5px;
        }
        .cw-bubble.user {
          background: linear-gradient(135deg, #4338ca, #6d28d9);
          color: #fff;
          border-bottom-right-radius: 5px;
          box-shadow: 0 4px 14px rgba(99,102,241,0.3);
        }
        .cw-time {
          display: block;
          font-size: 10.5px;
          color: #475569;
          margin-top: 4px;
        }
        .cw-row.user .cw-time { text-align: right; }

        /*  Product mini-card  */
        .cw-prod {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 9px 11px;
          border-radius: 12px;
          border: 1px solid rgba(255,255,255,0.06);
          background: rgba(255,255,255,0.025);
          text-decoration: none;
          transition: background 0.18s;
          margin-top: 5px;
        }
        .cw-prod:hover { background: rgba(129,140,248,0.1); border-color: rgba(129,140,248,0.25); }

        /*  Quick replies  */
        .cw-quick {
          flex-shrink: 0;
          padding: 8px 12px;
          display: flex;
          gap: 6px;
          overflow-x: auto;
          border-top: 1px solid rgba(255,255,255,0.04);
          background: rgba(255,255,255,0.015);
        }
        .cw-quick::-webkit-scrollbar { display: none; }
        .cw-qbtn {
          flex-shrink: 0;
          padding: 5px 12px;
          border-radius: 20px;
          border: 1px solid rgba(129,140,248,0.3);
          background: transparent;
          color: #a5b4fc;
          font-size: 12px;
          cursor: pointer;
          white-space: nowrap;
          transition: all 0.15s;
        }
        .cw-qbtn:hover {
          background: rgba(99,102,241,0.14);
          border-color: rgba(129,140,248,0.55);
          color: #c7d2fe;
        }

        /*  Input row  */
        .cw-input-row {
          flex-shrink: 0;
          padding: 12px;
          border-top: 1px solid rgba(255,255,255,0.04);
          display: flex;
          gap: 8px;
          align-items: center;
          background: rgba(255,255,255,0.015);
        }
        .cw-inp {
          flex: 1;
          background: rgba(255,255,255,0.055);
          border: 1px solid rgba(255,255,255,0.09);
          border-radius: 14px;
          padding: 10px 14px;
          font-size: 13.5px;
          color: #e2e8f0;
          outline: none;
          transition: all 0.2s;
          min-width: 0;
        }
        .cw-inp::placeholder { color: #3d4f6b; }
        .cw-inp:focus {
          border-color: rgba(129,140,248,0.45);
          background: rgba(255,255,255,0.08);
          box-shadow: 0 0 0 3px rgba(99,102,241,0.1);
        }
        .cw-send {
          width: 40px; height: 40px;
          border-radius: 12px;
          border: none;
          background: linear-gradient(135deg, #4338ca, #6d28d9);
          color: white;
          display: flex; align-items: center; justify-content: center;
          cursor: pointer;
          flex-shrink: 0;
          transition: all 0.2s;
          box-shadow: 0 4px 12px rgba(99,102,241,0.4);
        }
        .cw-send:hover:not(:disabled) { transform: scale(1.08); box-shadow: 0 6px 18px rgba(99,102,241,0.5); }
        .cw-send:disabled { opacity: 0.35; cursor: not-allowed; transform: none; }

        /*  FAB button  */
        .cw-fab {
          position: fixed;
          z-index: 10000;
          width: ${FAB_SIZE}px;
          height: ${FAB_SIZE}px;
          border-radius: 50%;
          background: linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%);
          border: 2px solid rgba(96,165,250,0.4);
          color: white;
          font-size: 24px;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: grab;
          touch-action: none;
          user-select: none;
          overflow: hidden;
          transition: box-shadow 0.25s, border-color 0.25s;
          animation: cwFabPulse 3s ease-in-out infinite;
          padding: 0;
        }
        .cw-fab:active { cursor: grabbing; }
        .cw-fab:hover {
          box-shadow: 0 10px 36px rgba(37,99,235,0.6);
          border-color: rgba(147,197,253,0.6);
          animation: none;
        }
        .cw-fab-open {
          animation: none;
          box-shadow: 0 8px 28px rgba(37,99,235,0.5);
        }
        .cw-badge {
          position: absolute;
          top: -5px; right: -5px;
          width: 16px; height: 16px;
          border-radius: 50%;
          background: #ef4444;
          border: 2px solid #0d1525;
          animation: cwBadgePop 1.5s ease-in-out infinite;
        }
      `}</style>

      {/*  Chat Window  */}
      {open && mounted && (
        <div id="chat-window" className="cw-window" style={getChatStyle()}>
          {/* Header */}
          <div className="cw-header">
            <div className="cw-avatar" style={{ padding:0, overflow:'hidden', background:'transparent', border:'2px solid rgba(255,255,255,0.3)' }}>
              <Image src="/icon_chatbot.png" alt="TechBot" width={40} height={40} style={{ objectFit:'cover', width:'100%', height:'100%', borderRadius:'50%' }} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontWeight: 700, color: '#fff', fontSize: 15, lineHeight: 1.2 }}>TechBot</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 3 }}>
                <div className="cw-status-dot" />
                <span style={{ fontSize: 12, color: 'rgba(255,255,255,0.6)' }}>Đang hoạt động</span>
              </div>
            </div>
            <button
              id="chat-close-btn"
              className="cw-header-close"
              onClick={() => setOpen(false)}
              aria-label="Đóng chat"
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <path d="M18 6L6 18M6 6l12 12"/>
              </svg>
            </button>
          </div>

          {/* Messages */}
          <div className="cw-messages">
            {messages.map(msg => (
              <div key={msg.id} className={`cw-row ${msg.role}`}>
              {msg.role === 'bot' && (
                <div className="cw-bot-avatar" style={{ padding:0, overflow:'hidden', background:'transparent' }}>
                  <Image src="/icon_chatbot.png" alt="Bot" width={28} height={28} style={{ objectFit:'cover', width:'100%', height:'100%', borderRadius:'50%' }} />
                </div>
              )}
                <div className="cw-msg-wrapper">
                  <div className={`cw-bubble ${msg.role}`}>{msg.text}</div>

                  {/* Product cards */}
                  {msg.products && msg.products.length > 0 && (
                    <div style={{ display: 'grid', gap: 5, marginTop: 6, width: '100%' }}>
                      {msg.products.map(p => (
                        <a key={p.id} href={`/products/${p.id}`} className="cw-prod">
                          {p.anh && (
                            <img src={p.anh} alt={p.ten}
                              style={{ width: 42, height: 42, objectFit: 'contain', borderRadius: 8, background: 'rgba(255,255,255,0.05)', flexShrink: 0 }} />
                          )}
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <p style={{ fontSize: 12, fontWeight: 600, color: '#cbd5e1', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.ten}</p>
                            <p style={{ fontSize: 12, fontWeight: 700, color: 'rgb(129,140,248)', marginTop: 2 }}>{fmt(p.gia)}</p>
                          </div>
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round"><path d="M9 18l6-6-6-6"/></svg>
                        </a>
                      ))}
                    </div>
                  )}
                  <span className="cw-time">{msg.time}</span>
                </div>
              </div>
            ))}

            {/* Typing */}
            {loading && (
              <div className="cw-row">
                <div className="cw-bot-avatar" style={{ padding:0, overflow:'hidden', background:'transparent' }}>
                  <Image src="/icon_chatbot.png" alt="Bot" width={28} height={28} style={{ objectFit:'cover', width:'100%', height:'100%', borderRadius:'50%' }} />
                </div>
                <div className="cw-bubble bot" style={{ padding: '13px 16px' }}>
                  <TypingDots />
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Quick replies */}
          <div className="cw-quick">
            {QUICK_REPLIES.map(r => (
              <button key={r} className="cw-qbtn" onClick={() => sendMessage(r)}>{r}</button>
            ))}
          </div>

          {/* Input */}
          <form className="cw-input-row" onSubmit={e => { e.preventDefault(); sendMessage(input); }}>
            <input
              ref={inputRef}
              id="chat-input"
              className="cw-inp"
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Nhập tin nhắn..."
              disabled={loading}
              autoComplete="off"
            />
            <button id="chat-send-btn" type="submit" className="cw-send"
              disabled={!input.trim() || loading} aria-label="Gửi">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <line x1="22" y1="2" x2="11" y2="13"/>
                <polygon points="22 2 15 22 11 13 2 9 22 2"/>
              </svg>
            </button>
          </form>
        </div>
      )}

      {/*  Draggable FAB  */}
      {mounted && (
        <button
          id="chat-fab-btn"
          className={`cw-fab${open ? ' cw-fab-open' : ''}`}
          style={{ left: fabPos.x, top: fabPos.y }}
          onMouseDown={onFabMouseDown}
          onTouchStart={onFabTouchStart}
          onClick={onFabClick}
          aria-label={open ? 'Đóng chatbot' : 'Mở chatbot'}
        >
          {open ? (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          ) : (
            <>
              <Image src="/icon_chatbot.png" alt="Chat" width={56} height={56}
                style={{ width:'100%', height:'100%', objectFit:'cover', borderRadius:'50%' }} />
              {hasNew && <span className="cw-badge" />}
            </>
          )}
        </button>
      )}
    </>
  );
}
