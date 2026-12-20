import { useEffect, useRef, useState } from "react";

interface Conversation {
  id: number;
  title: string;
  updated_at?: string;
}

interface Message {
  id: number;
  conversation_id: number;
  role: "user" | "assistant" | "system";
  content: string;
  created_at?: string;
}

interface Product {
  id: number;
  name: string;
  description?: string | null;
  price: number;
  stock: number;
  category_id: number;
  image_url?: string | null;
  is_active?: boolean;
}

interface AIChatPanelProps {
  onProductsFound?: (products: Product[]) => void;
  isLoggedIn?: boolean;
}

const API = "/api/ai";

export default function AIChatPanel({ onProductsFound, isLoggedIn = false }: AIChatPanelProps) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sendingIds, setSendingIds] = useState<Set<number>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [showNewChatDialog, setShowNewChatDialog] = useState(false);
  const [newChatTitle, setNewChatTitle] = useState("");

  // Helper to check if active conversation is sending
  const isSending = activeId ? sendingIds.has(activeId) : false;

  // Check if user can create more conversations (logged out users limited to 1)
  const canCreateConversation = isLoggedIn || conversations.length === 0;

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  async function apiRequest(url: string, options?: RequestInit) {
    const response = await fetch(url, {
      credentials: "include",
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options?.headers,
      },
    });

    if (!response.ok) {
      let detail = "Something went wrong.";
      try {
        const json = await response.json();
        detail = json.detail || json.message || detail;
      } catch { }
      throw new Error(detail);
    }

    if (response.status === 204) return null;
    return response.json();
  }

  async function loadConversations() {
    try {
      setLoading(true);
      setError(null);
      const data = await apiRequest(`${API}/conversations`);
      const items = Array.isArray(data) ? data : [];
      setConversations(items);
      if (items.length > 0) {
        const selected = items[0];
        setActiveId(selected.id);
        await loadMessages(selected.id);
      } else {
        setActiveId(null);
        setMessages([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load conversations.");
    } finally {
      setLoading(false);
    }
  }

  async function loadMessages(conversationId: number) {
    try {
      const data = await apiRequest(`${API}/conversations/${conversationId}/messages`);
      setMessages(Array.isArray(data) ? data : []);
    } catch (err) {
      setMessages([]);
      setError(err instanceof Error ? err.message : "Failed to load messages.");
    }
  }

  async function selectConversation(conversationId: number) {
    setActiveId(conversationId);
    setMessages([]);
    setError(null);
    setLoading(true);
    try {
      await loadMessages(conversationId);
    } finally {
      setLoading(false);
    }
  }

  async function createConversation() {
    // Prevent creating more conversations if logged out and already have one
    if (!canCreateConversation) {
      setError("Please log in to create more conversations.");
      setShowNewChatDialog(false);
      return;
    }

    const title = newChatTitle.trim() || "New conversation";
    try {
      setError(null);
      setLoading(true);
      const conversation = await apiRequest(
        `${API}/conversations`,
        { method: "POST", body: JSON.stringify({ title }) }
      );
      setConversations((prev) => [conversation, ...prev]);
      setActiveId(conversation.id);
      setMessages([]);
      setInput("");
      setShowNewChatDialog(false);
      setNewChatTitle("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create conversation.");
    } finally {
      setLoading(false);
    }
  }

  function handleNewChatClick() {
    if (!canCreateConversation) {
      setError("Please log in to create more conversations.");
      return;
    }
    setNewChatTitle("");
    setShowNewChatDialog(true);
  }

  async function deleteConversation(conversationId: number, e: React.MouseEvent) {
    e.stopPropagation();
    if (deletingId !== null) return;
    try {
      setDeletingId(conversationId);
      setError(null);
      await apiRequest(`${API}/conversations/${conversationId}`, { method: "DELETE" });
      const remaining = conversations.filter((c) => c.id !== conversationId);
      setConversations(remaining);
      if (activeId === conversationId) {
        if (remaining.length > 0) await selectConversation(remaining[0].id);
        else { setActiveId(null); setMessages([]); }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete conversation.");
    } finally {
      setDeletingId(null);
    }
  }

  async function sendMessage() {
    const content = input.trim();
    if (!content || !activeId || isSending) return;

    // Optimistic update: add user message immediately
    const tempUserMessage: Message = {
      id: Date.now(), // temporary ID
      conversation_id: activeId,
      role: "user",
      content,
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, tempUserMessage]);
    setSendingIds(prev => new Set(prev).add(activeId));
    setError(null);
    setInput("");

    try {
      // Send to API
      const payload: any = await apiRequest(
        `${API}/conversations/${activeId}/messages`,
        { method: "POST", body: JSON.stringify({ content }) }
      );

      // Surface the products the assistant found in the storefront search results
      const foundProducts = Array.isArray(payload?.products) ? payload.products : [];
      if (foundProducts.length > 0 && onProductsFound) {
        onProductsFound(foundProducts);
      }

      // Replace temp message with real one and add AI response
      // The API returns the AI message, so we need to load messages to get both
      await loadMessages(activeId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send message.");
      // On error, remove the optimistic message
      setMessages((prev) => prev.filter((m) => m.id !== tempUserMessage.id));
      // Still try to load real messages
      await loadMessages(activeId);
    } finally {
      setSendingIds(prev => {
        const next = new Set(prev);
        next.delete(activeId);
        return next;
      });
    }
  }

  useEffect(() => { loadConversations(); }, []);
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, isSending]);
  useEffect(() => { inputRef.current?.focus(); }, [activeId]);

  // Auto-open new chat dialog when no conversations exist
  useEffect(() => {
    if (!loading && conversations.length === 0 && !showNewChatDialog) {
      setShowNewChatDialog(true);
    }
  }, [loading, conversations.length, showNewChatDialog]);

  function renderMarkdown(content: string) {
    const parts = content.split(/(\*\*.*?\*\*|`.*?`|```[\s\S]*?```)/g);
    return parts.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
      if (part.startsWith("```") && part.endsWith("```")) {
        const code = part.slice(3, -3).trim();
        const lang = code.split("\n")[0];
        const codeContent = lang.includes("\n") ? code : code.slice(lang.length + 1);
        return <pre key={i} className="markdown-code-block"><code className={`language-${lang}`}>{codeContent}</code></pre>;
      }
      if (part.startsWith("`") && part.endsWith("`")) return <code key={i} className="markdown-inline-code">{part.slice(1, -1)}</code>;
      return <span key={i}>{part}</span>;
    });
  }

  function formatTime(dateString?: string) {
    if (!dateString) return "";
    return new Date(dateString).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }

  return (
    <div className="ai-panel">
      <style>{`
        /* =====================================================
           AI CHAT PANEL - Warm Minimalist Theme
           ===================================================== */
        
        :root {
          --bg: #faf8f5; --bg-elevated: #ffffff; --bg-muted: #f3f0eb;
          --fg: #1c1a18; --fg-muted: #6b6660; --fg-subtle: #a8a098;
          --brand: #c45d3d; --brand-light: #d97a5a; --brand-pale: #fceee8; --brand-dark: #9d4a2f;
          --accent: #7d9b76; --accent-light: #9abd93; --accent-pale: #eef5ed;
          --success: #6b8e5c; --success-pale: #eef5ec;
          --error: #c04d4d; --error-pale: #fceeee;
          --warning: #c9823c; --warning-pale: #fdf3e7;
          --border: #e8e4df; --border-strong: #ddd8d3;
          --shadow-sm: 0 1px 2px rgba(28,26,24,0.04), 0 1px 4px rgba(28,26,24,0.03);
          --shadow-md: 0 4px 12px rgba(28,26,24,0.06), 0 2px 4px rgba(28,26,24,0.04);
          --shadow-lg: 0 12px 32px rgba(28,26,24,0.08), 0 4px 12px rgba(28,26,24,0.05);
          --shadow-xl: 0 20px 48px rgba(28,26,24,0.1), 0 8px 16px rgba(28,26,24,0.06);
          --radius-sm: 8px; --radius-md: 12px; --radius-lg: 16px; --radius-xl: 24px; --radius-full: 9999px;
          --transition-fast: 150ms cubic-bezier(0.4, 0, 0.2, 1);
          --transition-base: 250ms cubic-bezier(0.4, 0, 0.2, 1);
          --transition-spring: 350ms cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        .ai-panel {
          display: flex;
          flex-direction: column;
          height: 100%;
          min-height: 500px;
          background: var(--bg-elevated);
          border: 1px solid var(--border);
          border-radius: var(--radius-xl);
          overflow: hidden;
          box-shadow: var(--shadow-md);
          color: var(--fg);
          font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }

        /* Header */
        .ai-header {
          padding: 20px 20px 16px;
          border-bottom: 1px solid var(--border);
          background: var(--bg-muted);
        }

        .ai-header-content {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .ai-brand-wrapper {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .ai-brand-icon {
          width: 36px;
          height: 36px;
          border-radius: 10px;
          background: linear-gradient(135deg, var(--brand) 0%, var(--brand-light) 100%);
          display: flex;
          align-items: center;
          justify-content: center;
          color: white;
          font-size: 16px;
          box-shadow: var(--shadow-md);
        }

        .ai-brand-text {
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .ai-brand {
          font-size: 16px;
          font-weight: 700;
          color: var(--fg);
          letter-spacing: -0.02em;
        }

        .ai-status {
          font-size: 10px;
          font-weight: 500;
          color: var(--accent);
          text-transform: uppercase;
          letter-spacing: 0.08em;
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .ai-status::before {
          content: "";
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: var(--accent);
          box-shadow: 0 0 8px var(--accent);
          animation: pulse 2s infinite;
        }

        @keyframes pulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.5; transform: scale(0.8); }
        }

        .ai-new-btn {
          background: var(--bg-elevated);
          color: var(--brand);
          border: 1px solid var(--brand);
          border-radius: 10px;
          padding: 10px 16px;
          cursor: pointer;
          font-weight: 600;
          font-size: 12px;
          font-family: inherit;
          letter-spacing: 0.02em;
          transition: all var(--transition-fast);
          display: flex;
          align-items: center;
          gap: 6px;
          white-space: nowrap;
        }

        .ai-new-btn:hover:not(:disabled) {
          background: var(--brand);
          color: white;
          transform: translateY(-1px);
          box-shadow: var(--shadow-md);
        }

        .ai-new-btn:disabled { opacity: 0.5; cursor: not-allowed; }

        .ai-new-btn svg { width: 14px; height: 14px; stroke-width: 2.5; }

        /* Conversations List */
        .ai-conversations-section {
          padding: 14px 16px;
          border-bottom: 1px solid var(--border);
          background: var(--bg-muted);
          max-height: 180px;
          overflow-y: auto;
          scrollbar-width: thin;
          scrollbar-color: var(--brand) transparent;
        }

        .ai-conversations-section::-webkit-scrollbar { width: 6px; }
        .ai-conversations-section::-webkit-scrollbar-track { background: transparent; }
        .ai-conversations-section::-webkit-scrollbar-thumb { background: var(--brand); border-radius: 3px; }

        .ai-section-label {
          font-size: 9px;
          font-weight: 700;
          letter-spacing: 0.15em;
          color: var(--fg-subtle);
          text-transform: uppercase;
          margin: 0 0 10px 4px;
        }

        .ai-conversation {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          padding: 10px 12px;
          margin-bottom: 6px;
          border-radius: 12px;
          cursor: pointer;
          border: 1px solid transparent;
          color: var(--fg-muted);
          font-size: 13px;
          font-weight: 500;
          transition: all var(--transition-fast);
          position: relative;
          overflow: hidden;
        }

        .ai-conversation::before {
          content: "";
          position: absolute;
          left: 0;
          top: 0;
          bottom: 0;
          width: 3px;
          background: transparent;
          transition: background var(--transition-fast);
        }

        .ai-conversation:hover {
          background: var(--brand-pale);
          border-color: var(--brand);
        }

        .ai-conversation.active {
          background: var(--brand-pale);
          border-color: var(--brand);
          color: var(--brand);
        }

        .ai-conversation.active::before {
          background: linear-gradient(180deg, var(--brand), var(--brand-light));
        }

        .ai-conversation-icon {
          width: 28px;
          height: 28px;
          border-radius: 8px;
          background: var(--bg-muted);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
          color: var(--brand);
          flex-shrink: 0;
          transition: all var(--transition-fast);
        }

        .ai-conversation.active .ai-conversation-icon {
          background: linear-gradient(135deg, var(--brand), var(--brand-light));
          color: white;
        }

        .ai-conversation-title {
          overflow: hidden;
          white-space: nowrap;
          text-overflow: ellipsis;
          flex: 1;
          min-width: 0;
          line-height: 1.4;
        }

        .ai-delete {
          width: 26px;
          height: 26px;
          border: none;
          background: transparent;
          color: var(--fg-subtle);
          cursor: pointer;
          font-size: 16px;
          border-radius: 6px;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all var(--transition-fast);
          opacity: 0;
          flex-shrink: 0;
        }

        .ai-conversation:hover .ai-delete { opacity: 1; }
        .ai-delete:hover { color: var(--error); background: var(--error-pale); }

        /* Messages Area */
        .ai-messages {
          flex: 1;
          min-height: 0;
          overflow-y: auto;
          padding: 20px 16px;
          display: flex;
          flex-direction: column;
          gap: 16px;
          scrollbar-width: thin;
          scrollbar-color: var(--brand) transparent;
        }

        .ai-messages::-webkit-scrollbar { width: 6px; }
        .ai-messages::-webkit-scrollbar-track { background: transparent; }
        .ai-messages::-webkit-scrollbar-thumb { background: var(--brand); border-radius: 3px; }

        .ai-empty {
          margin: auto;
          text-align: center;
          color: var(--fg-subtle);
          padding: 24px 16px;
          line-height: 1.7;
          max-width: 280px;
        }

        .ai-empty-icon {
          font-size: 42px;
          margin-bottom: 14px;
          opacity: 0.5;
          animation: float 3s ease-in-out infinite;
        }

        @keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-6px); } }

        .ai-empty strong { display: block; font-size: 15px; font-weight: 600; color: var(--fg); margin-bottom: 6px; }

        /* Message Bubbles */
        .ai-message {
          max-width: 85%;
          padding: 14px 16px;
          border-radius: 18px;
          font-size: 13.5px;
          line-height: 1.7;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
          animation: messageIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
          position: relative;
        }

        @keyframes messageIn { from { opacity: 0; transform: translateY(12px) scale(0.96); } to { opacity: 1; transform: translateY(0) scale(1); } }

        .ai-message.user {
          align-self: flex-end;
          background: var(--brand);
          color: white;
          border-bottom-right-radius: 6px;
          box-shadow: 0 4px 20px rgba(196, 93, 61, 0.25);
        }

        .ai-message.assistant {
          align-self: flex-start;
          background: var(--bg-muted);
          border: 1px solid var(--border);
          color: var(--fg);
          border-bottom-left-radius: 6px;
          box-shadow: var(--shadow-sm);
        }

        .ai-message-header {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 8px;
          padding-bottom: 8px;
          border-bottom: 1px solid var(--border);
        }

        .ai-message-avatar {
          width: 24px;
          height: 24px;
          border-radius: 6px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 11px;
          flex-shrink: 0;
        }

        .ai-message.user .ai-message-avatar { background: rgba(255,255,255,0.2); color: white; }
        .ai-message.assistant .ai-message-avatar { background: var(--brand); color: white; }

        .ai-message-role { font-size: 10px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; opacity: 0.8; }
        .ai-message-time { font-size: 10px; opacity: 0.5; margin-left: auto; font-variant-numeric: tabular-nums; }

        .ai-message-content { word-break: break-word; }
        .ai-message-content code { font-family: "JetBrains Mono", "Fira Code", monospace; }

        .markdown-inline-code {
          background: var(--bg-muted);
          padding: 2px 6px;
          border-radius: 4px;
          font-size: 0.9em;
          color: var(--brand);
          border: 1px solid var(--border);
        }

        .ai-message.user .markdown-inline-code {
          background: rgba(255,255,255,0.2);
          color: var(--brand-light);
          border-color: rgba(255,255,255,0.3);
        }

        .markdown-code-block {
          background: var(--bg-muted);
          border: 1px solid var(--border);
          border-radius: 10px;
          padding: 12px;
          margin: 8px 0;
          overflow-x: auto;
          font-size: 11.5px;
          line-height: 1.6;
        }

        .markdown-code-block code { color: var(--fg); font-family: inherit; }

        /* Typing Indicator */
        .ai-typing {
          align-self: flex-start;
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 12px 16px;
          background: var(--accent-pale);
          border: 1px solid var(--accent);
          border-radius: 18px;
          border-bottom-left-radius: 6px;
          color: var(--accent);
          font-size: 12.5px;
          font-weight: 500;
        }

        .ai-typing-dots { display: flex; gap: 3px; }
        .ai-typing-dots span {
          width: 6px; height: 6px; border-radius: 50%; background: currentColor;
          animation: typingDot 1.4s infinite ease-in-out both;
        }
        .ai-typing-dots span:nth-child(1) { animation-delay: -0.32s; }
        .ai-typing-dots span:nth-child(2) { animation-delay: -0.16s; }

        @keyframes typingDot {
          0%, 80%, 100% { transform: scale(0.8); opacity: 0.4; }
          40% { transform: scale(1); opacity: 1; }
        }

        /* Error Toast */
        .ai-error {
          margin: 0 16px 12px;
          padding: 12px 14px;
          color: var(--error);
          background: var(--error-pale);
          border: 1px solid var(--error);
          border-radius: 12px;
          font-size: 12px;
          overflow-wrap: anywhere;
          display: flex;
          align-items: flex-start;
          gap: 10px;
          animation: slideDown 0.3s ease;
        }

        @keyframes slideDown { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }

        .ai-error-icon { flex-shrink: 0; width: 18px; height: 18px; margin-top: 2px; }

        /* Input Area */
        .ai-input-area {
          padding: 16px;
          border-top: 1px solid var(--border);
          background: var(--bg-muted);
        }

        .ai-input-wrapper {
          display: flex;
          gap: 10px;
          align-items: flex-end;
          background: var(--bg-elevated);
          border: 1px solid var(--border);
          border-radius: 16px;
          padding: 8px;
          transition: all var(--transition-fast);
        }

        .ai-input-wrapper:focus-within {
          border-color: var(--brand);
          box-shadow: 0 0 0 3px var(--brand-pale), var(--shadow-md);
        }

        .ai-input {
          flex: 1;
          min-width: 0;
          resize: none;
          max-height: 140px;
          min-height: 42px;
          background: transparent;
          border: none;
          outline: none;
          color: var(--fg);
          font: inherit;
          font-size: 13.5px;
          line-height: 1.6;
          padding: 10px 4px;
          font-family: inherit;
        }

        .ai-input::placeholder { color: var(--fg-subtle); }

        .ai-send {
          width: 42px;
          height: 42px;
          flex-shrink: 0;
          border: none;
          border-radius: 12px;
          background: var(--brand);
          color: white;
          font-size: 18px;
          font-weight: 700;
          cursor: pointer;
          transition: all var(--transition-fast);
          display: flex;
          align-items: center;
          justify-content: center;
          line-height: 1;
        }

        .ai-send:hover:not(:disabled) {
          background: var(--brand-dark);
          transform: scale(1.05);
          box-shadow: var(--shadow-md);
        }

        .ai-send:active:not(:disabled) { transform: scale(0.98); }
        .ai-send:disabled { opacity: 0.35; cursor: not-allowed; transform: none; box-shadow: none; }

        .ai-footer {
          text-align: center;
          color: var(--fg-subtle);
          font-size: 10px;
          margin-top: 10px;
          letter-spacing: 0.02em;
        }

        /* New Chat Dialog */
        .ai-dialog-overlay {
          position: fixed;
          inset: 0;
          background: rgba(28, 26, 24, 0.6);
          backdrop-filter: blur(4px);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          animation: fadeIn 0.25s ease;
          padding: 20px;
        }

        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }

        .ai-dialog {
          background: var(--bg-elevated);
          border: 1px solid var(--border);
          border-radius: 20px;
          padding: 28px;
          width: 100%;
          max-width: 420px;
          box-shadow: var(--shadow-xl);
          animation: slideUp 0.35s cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        @keyframes slideUp { from { opacity: 0; transform: translateY(24px) scale(0.96); } to { opacity: 1; transform: translateY(0) scale(1); } }

        .ai-dialog-title {
          margin: 0 0 20px;
          font-size: 18px;
          font-weight: 700;
          color: var(--fg);
        }

        .ai-dialog-input {
          width: 100%;
          padding: 14px 16px;
          border-radius: 12px;
          background: var(--bg-muted);
          border: 1px solid var(--border);
          color: var(--fg);
          font: inherit;
          font-size: 14px;
          margin-bottom: 20px;
          outline: none;
          transition: all var(--transition-fast);
          box-sizing: border-box;
        }

        .ai-dialog-input:focus {
          border-color: var(--brand);
          box-shadow: 0 0 0 3px var(--brand-pale);
        }

        .ai-dialog-input::placeholder { color: var(--fg-subtle); }

        .ai-dialog-actions { display: flex; justify-content: flex-end; gap: 12px; }

        .ai-dialog-btn {
          padding: 12px 24px;
          border-radius: 10px;
          font-weight: 600;
          font-size: 13px;
          font-family: inherit;
          cursor: pointer;
          transition: all var(--transition-fast);
          border: none;
        }

        .ai-dialog-cancel {
          background: var(--bg-muted);
          color: var(--fg-muted);
          border: 1px solid var(--border);
        }

        .ai-dialog-cancel:hover:not(:disabled) { background: var(--border); color: var(--fg); }

        .ai-dialog-confirm { background: var(--brand); color: white; }

        .ai-dialog-confirm:hover:not(:disabled) { background: var(--brand-dark); transform: scale(1.02); box-shadow: var(--shadow-md); }

        .ai-dialog-btn:disabled { opacity: 0.5; cursor: not-allowed; }

        /* Responsive */
        @media (max-width: 900px) {
          .ai-panel { min-height: 400px; border-radius: 16px; }
          .ai-conversations-section { max-height: 140px; }
        }

        @media (max-width: 600px) {
          .ai-message { max-width: 92%; }
          .ai-header { padding: 16px; }
          .ai-brand { font-size: 14px; }
          .ai-new-btn span { display: none; }
          .ai-new-btn { padding: 10px; }
        }

        /* Scrollbar for webkit */
        *::-webkit-scrollbar { width: 6px; height: 6px; }
        *::-webkit-scrollbar-track { background: transparent; }
        *::-webkit-scrollbar-thumb { background: var(--brand); border-radius: 3px; }
        *::-webkit-scrollbar-thumb:hover { background: var(--brand-dark); }
      `}</style>

      {/* HEADER */}
      <header className="ai-header">
        <div className="ai-header-content">
          <div className="ai-brand-wrapper">
            <div className="ai-brand-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2a8 8 0 0 1 8 8H2a8 8 0 0 1 8-8z" />
                <path d="M8 14a4 4 0 0 1 8 0" />
                <circle cx="12" cy="12" r="1" />
              </svg>
            </div>
            <div className="ai-brand-text">
              <span className="ai-brand">Support Assistant</span>
              <span className="ai-status"><span>Powered by Ollama</span></span>
            </div>
          </div>

          <button
            className="ai-new-btn"
            onClick={handleNewChatClick}
            disabled={loading || isSending || !canCreateConversation}
            aria-label="Start new conversation"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            <span>New chat</span>
            {!canCreateConversation && <span style={{fontSize: 10, opacity: 0.7, marginLeft: 6}}>(login for more)</span>}
          </button>
        </div>
      </header>

      {/* NEW CHAT DIALOG */}
      {showNewChatDialog && (
        <div className="ai-dialog-overlay" onClick={() => setShowNewChatDialog(false)} role="dialog" aria-modal="true" aria-labelledby="dialog-title">
          <div className="ai-dialog" onClick={(e) => e.stopPropagation()}>
            <h3 id="dialog-title" className="ai-dialog-title">Start New Conversation</h3>
            <input
              type="text"
              id="new-chat-title"
              className="ai-dialog-input"
              placeholder="Conversation title (optional)"
              value={newChatTitle}
              onChange={(e) => setNewChatTitle(e.target.value)}
              autoFocus
              maxLength={100}
            />
            <div className="ai-dialog-actions">
              <button className="ai-dialog-btn ai-dialog-cancel" onClick={() => setShowNewChatDialog(false)} disabled={loading}>Cancel</button>
              <button className="ai-dialog-btn ai-dialog-confirm" onClick={createConversation} disabled={loading || isSending}>{loading ? "Creating…" : "Create"}</button>
            </div>
          </div>
        </div>
      )}

      {/* CONVERSATION HISTORY */}
      <section className="ai-conversations-section" aria-label="Conversations">
        <div className="ai-section-label">Conversations</div>

        {conversations.length === 0 && (
          <div style={{ fontSize: 12, color: "var(--fg-subtle)", padding: "8px 4px" }}>
            No conversations yet. Start a new chat!
          </div>
        )}

        {!canCreateConversation && conversations.length > 0 && (
          <div style={{ fontSize: 12, color: "var(--brand)", padding: "8px 4px", fontWeight: 500 }}>
            Log in to create more conversations
          </div>
        )}

        {conversations.map((conversation) => (
          <div
            key={conversation.id}
            className={`ai-conversation ${activeId === conversation.id ? "active" : ""}`}
            onClick={() => selectConversation(conversation.id)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && selectConversation(conversation.id)}
            aria-current={activeId === conversation.id ? "true" : undefined}
            aria-label={conversation.title || "New conversation"}
          >
            <span className="ai-conversation-icon" aria-hidden="true">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </span>

            <span className="ai-conversation-title">{conversation.title || "New conversation"}</span>

            <button
              className="ai-delete"
              title="Delete conversation"
              disabled={deletingId === conversation.id}
              onClick={(e) => deleteConversation(conversation.id, e)}
              aria-label={`Delete ${conversation.title || "conversation"}`}
            >
              {deletingId === conversation.id ? <span style={{fontSize: 10}}>…</span> : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                </svg>
              )}
            </button>
          </div>
        ))}
      </section>

      {/* MESSAGES */}
      <section className="ai-messages" aria-label="Messages" role="log" aria-live="polite">
        {!activeId ? (
          <div className="ai-empty">
            <div className="ai-empty-icon" aria-hidden="true">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{opacity: 0.5}}>
                <path d="M12 2a8 8 0 0 1 8 8H2a8 8 0 0 1 8-8z" />
                <path d="M8 14a4 4 0 0 1 8 0" />
                <circle cx="12" cy="12" r="1" />
              </svg>
            </div>
            <strong>Welcome to Support Assistant</strong>
            <div>Create a new conversation to start chatting.</div>
          </div>
        ) : loading ? (
          <div className="ai-empty">
            <div className="ai-typing-dots" style={{justifyContent: "center", gap: 6}}><span></span><span></span><span></span></div>
            <div style={{marginTop: 12, color: "var(--fg-subtle)", fontSize: 13}}>Loading conversation…</div>
          </div>
        ) : messages.length === 0 ? (
          <div className="ai-empty">
            <div className="ai-empty-icon" aria-hidden="true">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{opacity: 0.5}}>
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                <path d="M8 10h8" />
                <path d="M8 14h5" />
              </svg>
            </div>
            <strong>What can I help you with?</strong>
            <div>Ask me anything to get started.</div>
          </div>
        ) : (
          messages.map((message) => (
            <article
              key={message.id}
              className={`ai-message ${message.role === "user" ? "user" : "assistant"}`}
              data-role={message.role}
            >
              <header className="ai-message-header">
                <div className="ai-message-avatar" aria-hidden="true">
                  {message.role === "user" ? (
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                  ) : (
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 2a8 8 0 0 1 8 8H2a8 8 0 0 1 8-8z" />
                      <path d="M8 14a4 4 0 0 1 8 0" />
                      <circle cx="12" cy="12" r="1" />
                    </svg>
                  )}
                </div>
                <span className="ai-message-role">{message.role === "user" ? "You" : "AI Assistant"}</span>
                <time className="ai-message-time" dateTime={message.created_at}>{formatTime(message.created_at)}</time>
              </header>
              <div className="ai-message-content">
                {message.role === "assistant" ? renderMarkdown(message.content) : message.content}
              </div>
            </article>
          ))
        )}

        {isSending && (
          <div className="ai-typing" aria-live="polite" aria-label="AI is typing">
            <div className="ai-typing-dots"><span></span><span></span><span></span></div>
            <span>AI is thinking</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </section>

      {/* ERROR */}
      {error && (
        <div className="ai-error" role="alert">
          <svg className="ai-error-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <span>{error}</span>
        </div>
      )}

      {/* INPUT */}
      <footer className="ai-input-area">
        <div className="ai-input-wrapper">
          <textarea
            ref={inputRef}
            className="ai-input"
            placeholder={activeId ? "Message Support Assistant…" : "Create a chat first…"}
            value={input}
            disabled={!activeId || isSending}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
            rows={1}
            aria-label={activeId ? "Your message" : "Create a conversation first"}
            style={{height: "auto"}}
          />

          <button
            className="ai-send"
            onClick={sendMessage}
            disabled={!activeId || !input.trim() || isSending}
            aria-label={isSending ? "Sending…" : "Send message"}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </div>

        <div className="ai-footer">Enter to send · Shift + Enter for new line</div>
      </footer>
    </div>
  );
}