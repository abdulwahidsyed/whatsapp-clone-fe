import React, { useEffect, useMemo, useRef, useState } from "react";
import styled, { css } from "styled-components";

/**
 * WhatsApp-like Chat Page
 * - Responsive layout
 * - Styled Components
 * - Frontend-only WebSocket API wrapper
 *
 * To use:
 * 1. npm i styled-components
 * 2. Render <WhatsAppChatPage />
 * 3. Replace WS_URL with your real websocket server when ready
 */

const WS_URL = "ws://localhost:8080";

/* -------------------------------------------------------------------------- */
/*                            WebSocket Frontend API                           */
/* -------------------------------------------------------------------------- */

class ChatSocketService {
  constructor(url) {
    this.url = url;
    this.socket = null;
    this.listeners = new Map();
    this.connectionListeners = new Set();
    this.reconnectTimer = null;
    this.shouldReconnect = true;
    this.reconnectDelay = 3000;
    this.heartbeatTimer = null;
  }

  connect() {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      return;
    }

    this.socket = new WebSocket(this.url);

    this.socket.onopen = () => {
      this.notifyConnection({ status: "connected" });
      this.startHeartbeat();
    };

    this.socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        const eventName = data?.event;
        if (eventName) {
          this.emitToSubscribers(eventName, data.payload);
        }
      } catch (error) {
        console.error("Invalid WS message:", error);
      }
    };

    this.socket.onerror = () => {
      this.notifyConnection({ status: "error" });
    };

    this.socket.onclose = () => {
      this.notifyConnection({ status: "disconnected" });
      this.stopHeartbeat();

      if (this.shouldReconnect) {
        this.reconnectTimer = setTimeout(() => {
          this.connect();
        }, this.reconnectDelay);
      }
    };
  }

  disconnect() {
    this.shouldReconnect = false;
    this.stopHeartbeat();
    clearTimeout(this.reconnectTimer);
    if (this.socket) {
      this.socket.close();
    }
  }

  startHeartbeat() {
    this.stopHeartbeat();
    this.heartbeatTimer = setInterval(() => {
      this.send("ping", { time: new Date().toISOString() });
    }, 20000);
  }

  stopHeartbeat() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  send(event, payload) {
    if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
      console.warn("WebSocket is not connected");
      return false;
    }

    this.socket.send(
      JSON.stringify({
        event,
        payload,
      }),
    );

    return true;
  }

  subscribe(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }

    this.listeners.get(event).add(callback);

    return () => {
      this.listeners.get(event)?.delete(callback);
    };
  }

  onConnectionChange(callback) {
    this.connectionListeners.add(callback);

    return () => {
      this.connectionListeners.delete(callback);
    };
  }

  emitToSubscribers(event, payload) {
    const callbacks = this.listeners.get(event);
    if (!callbacks) return;

    callbacks.forEach((callback) => callback(payload));
  }

  notifyConnection(payload) {
    this.connectionListeners.forEach((callback) => callback(payload));
  }

  // Example chat APIs - frontend only
  joinChat(chatId, userId) {
    return this.send("join_chat", { chatId, userId });
  }

  leaveChat(chatId, userId) {
    return this.send("leave_chat", { chatId, userId });
  }

  sendMessage(messageData) {
    return this.send("send_message", messageData);
  }

  typing(chatId, userId, isTyping) {
    return this.send("typing", { chatId, userId, isTyping });
  }

  markAsRead(chatId, userId) {
    return this.send("mark_as_read", { chatId, userId });
  }
}

const socketService = new ChatSocketService(WS_URL);

/* -------------------------------------------------------------------------- */
/*                                  Mock Data                                 */
/* -------------------------------------------------------------------------- */

const currentUser = {
  id: "u1",
  name: "You",
  avatar: "Y",
};

const initialChats = [
  {
    id: "c1",
    name: "Ravi Teja",
    avatar: "R",
    lastMessage: "Let's finalize the deployment today.",
    lastMessageTime: "10:42 AM",
    unreadCount: 2,
    online: true,
    typing: false,
  },
  {
    id: "c2",
    name: "Aisha Khan",
    avatar: "A",
    lastMessage: "Can you share the updated UI?",
    lastMessageTime: "09:18 AM",
    unreadCount: 0,
    online: false,
    typing: false,
  },
  {
    id: "c3",
    name: "Event Managers",
    avatar: "E",
    lastMessage: "Meeting moved to 4 PM.",
    lastMessageTime: "Yesterday",
    unreadCount: 4,
    online: false,
    typing: false,
  },
  {
    id: "c4",
    name: "Design Team",
    avatar: "D",
    lastMessage: "Please review the new screens.",
    lastMessageTime: "Yesterday",
    unreadCount: 0,
    online: true,
    typing: false,
  },
];

const initialMessages = {
  c1: [
    {
      id: "m1",
      chatId: "c1",
      senderId: "u2",
      text: "Hey, did you check the build?",
      time: "10:35 AM",
      status: "read",
    },
    {
      id: "m2",
      chatId: "c1",
      senderId: "u1",
      text: "Yes, I checked. One issue is there in login flow.",
      time: "10:37 AM",
      status: "read",
    },
    {
      id: "m3",
      chatId: "c1",
      senderId: "u2",
      text: "Let's finalize the deployment today.",
      time: "10:42 AM",
      status: "delivered",
    },
  ],
  c2: [
    {
      id: "m4",
      chatId: "c2",
      senderId: "u2",
      text: "Can you share the updated UI?",
      time: "09:18 AM",
      status: "read",
    },
  ],
  c3: [
    {
      id: "m5",
      chatId: "c3",
      senderId: "u2",
      text: "Meeting moved to 4 PM.",
      time: "Yesterday",
      status: "read",
    },
  ],
  c4: [
    {
      id: "m6",
      chatId: "c4",
      senderId: "u2",
      text: "Please review the new screens.",
      time: "Yesterday",
      status: "read",
    },
  ],
};

/* -------------------------------------------------------------------------- */
/*                               Main Component                               */
/* -------------------------------------------------------------------------- */

export default function WhatsAppChatPage() {
  const [chats, setChats] = useState(initialChats);
  const [messagesByChat, setMessagesByChat] = useState(initialMessages);
  const [selectedChatId, setSelectedChatId] = useState(
    initialChats[0]?.id || null,
  );
  const [messageInput, setMessageInput] = useState("");
  const [searchText, setSearchText] = useState("");
  const [connectionStatus, setConnectionStatus] = useState("connecting");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [typingUsers, setTypingUsers] = useState({});
  const messageListRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  useEffect(() => {
    socketService.connect();

    const unsubscribeConnection = socketService.onConnectionChange(
      ({ status }) => {
        setConnectionStatus(status);
      },
    );

    const unsubscribeMessage = socketService.subscribe(
      "receive_message",
      (payload) => {
        if (!payload?.chatId) return;

        setMessagesByChat((prev) => ({
          ...prev,
          [payload.chatId]: [...(prev[payload.chatId] || []), payload],
        }));

        setChats((prev) =>
          prev.map((chat) =>
            chat.id === payload.chatId
              ? {
                  ...chat,
                  lastMessage: payload.text,
                  lastMessageTime: payload.time,
                  unreadCount:
                    payload.chatId === selectedChatId
                      ? chat.unreadCount
                      : chat.unreadCount + 1,
                }
              : chat,
          ),
        );
      },
    );

    const unsubscribeTyping = socketService.subscribe("typing", (payload) => {
      if (!payload?.chatId) return;

      setTypingUsers((prev) => ({
        ...prev,
        [payload.chatId]: payload.isTyping,
      }));

      setChats((prev) =>
        prev.map((chat) =>
          chat.id === payload.chatId
            ? {
                ...chat,
                typing: payload.isTyping,
              }
            : chat,
        ),
      );
    });

    return () => {
      unsubscribeConnection();
      unsubscribeMessage();
      unsubscribeTyping();
      socketService.disconnect();
    };
  }, [selectedChatId]);

  useEffect(() => {
    if (!selectedChatId) return;
    socketService.joinChat(selectedChatId, currentUser.id);
    socketService.markAsRead(selectedChatId, currentUser.id);

    setChats((prev) =>
      prev.map((chat) =>
        chat.id === selectedChatId
          ? {
              ...chat,
              unreadCount: 0,
            }
          : chat,
      ),
    );
  }, [selectedChatId]);

  useEffect(() => {
    if (messageListRef.current) {
      messageListRef.current.scrollTop = messageListRef.current.scrollHeight;
    }
  }, [messagesByChat, selectedChatId]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth <= 900) {
        setIsSidebarOpen(false);
      } else {
        setIsSidebarOpen(true);
      }
    };

    handleResize();
    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  const selectedChat = useMemo(
    () => chats.find((chat) => chat.id === selectedChatId) || null,
    [chats, selectedChatId],
  );

  const chatMessages = useMemo(() => {
    return messagesByChat[selectedChatId] || [];
  }, [messagesByChat, selectedChatId]);

  const filteredChats = useMemo(() => {
    return chats.filter((chat) =>
      chat.name.toLowerCase().includes(searchText.trim().toLowerCase()),
    );
  }, [chats, searchText]);

  const handleSelectChat = (chatId) => {
    setSelectedChatId(chatId);
    if (window.innerWidth <= 900) {
      setIsSidebarOpen(false);
    }
  };

  const handleSendMessage = () => {
    const text = messageInput.trim();
    if (!text || !selectedChatId) return;

    const newMessage = {
      id: `m-${Date.now()}`,
      chatId: selectedChatId,
      senderId: currentUser.id,
      text,
      time: formatTime(new Date()),
      status: "sent",
    };

    setMessagesByChat((prev) => ({
      ...prev,
      [selectedChatId]: [...(prev[selectedChatId] || []), newMessage],
    }));

    setChats((prev) =>
      prev.map((chat) =>
        chat.id === selectedChatId
          ? {
              ...chat,
              lastMessage: text,
              lastMessageTime: newMessage.time,
            }
          : chat,
      ),
    );

    socketService.sendMessage(newMessage);
    socketService.typing(selectedChatId, currentUser.id, false);
    setMessageInput("");
  };

  const handleInputChange = (event) => {
    const value = event.target.value;
    setMessageInput(value);

    if (!selectedChatId) return;

    socketService.typing(selectedChatId, currentUser.id, true);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      socketService.typing(selectedChatId, currentUser.id, false);
    }, 1000);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <Page>
      <ChatShell>
        <Sidebar $open={isSidebarOpen}>
          <SidebarHeader>
            <ProfileRow>
              <AvatarCircle>{currentUser.avatar}</AvatarCircle>
              <ProfileMeta>
                <ProfileName>{currentUser.name}</ProfileName>
                <ConnectionBadge $status={connectionStatus}>
                  {connectionStatus}
                </ConnectionBadge>
              </ProfileMeta>
            </ProfileRow>
          </SidebarHeader>

          <SearchWrap>
            <SearchInput
              type="text"
              placeholder="Search or start new chat"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
          </SearchWrap>

          <ChatList>
            {filteredChats.map((chat) => (
              <ChatListItem
                key={chat.id}
                $active={chat.id === selectedChatId}
                onClick={() => handleSelectChat(chat.id)}
              >
                <AvatarWrap>
                  <AvatarCircle>{chat.avatar}</AvatarCircle>
                  {chat.online && <OnlineDot />}
                </AvatarWrap>

                <ChatItemContent>
                  <ChatItemTop>
                    <ChatName>{chat.name}</ChatName>
                    <ChatMetaTime>{chat.lastMessageTime}</ChatMetaTime>
                  </ChatItemTop>

                  <ChatItemBottom>
                    <LastMessage $typing={chat.typing}>
                      {chat.typing ? "Typing..." : chat.lastMessage}
                    </LastMessage>

                    {chat.unreadCount > 0 && (
                      <UnreadBadge>{chat.unreadCount}</UnreadBadge>
                    )}
                  </ChatItemBottom>
                </ChatItemContent>
              </ChatListItem>
            ))}
          </ChatList>
        </Sidebar>

        <MainPanel>
          <TopBar>
            <TopBarLeft>
              <MobileMenuButton
                onClick={() => setIsSidebarOpen((prev) => !prev)}
              >
                ☰
              </MobileMenuButton>

              {selectedChat && (
                <SelectedChatInfo>
                  <AvatarWrap>
                    <AvatarCircle>{selectedChat.avatar}</AvatarCircle>
                    {selectedChat.online && <OnlineDot />}
                  </AvatarWrap>

                  <SelectedChatMeta>
                    <SelectedChatName>{selectedChat.name}</SelectedChatName>
                    <SelectedChatStatus>
                      {typingUsers[selectedChat.id]
                        ? "typing..."
                        : selectedChat.online
                          ? "online"
                          : "last seen recently"}
                    </SelectedChatStatus>
                  </SelectedChatMeta>
                </SelectedChatInfo>
              )}
            </TopBarLeft>
          </TopBar>

          <MessagesArea ref={messageListRef}>
            {chatMessages.map((message) => {
              const isMine = message.senderId === currentUser.id;

              return (
                <MessageRow key={message.id} $isMine={isMine}>
                  <MessageBubble $isMine={isMine}>
                    <MessageText>{message.text}</MessageText>
                    <MessageMeta>
                      <MessageTime>{message.time}</MessageTime>
                      {isMine && (
                        <MessageStatus>
                          {renderStatus(message.status)}
                        </MessageStatus>
                      )}
                    </MessageMeta>
                  </MessageBubble>
                </MessageRow>
              );
            })}
          </MessagesArea>

          <InputBar>
            <ChatInput
              placeholder="Type a message"
              value={messageInput}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
            />
            <SendButton onClick={handleSendMessage}>Send</SendButton>
          </InputBar>
        </MainPanel>
      </ChatShell>
    </Page>
  );
}

/* -------------------------------------------------------------------------- */
/*                                  Helpers                                   */
/* -------------------------------------------------------------------------- */

function formatTime(date) {
  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function renderStatus(status) {
  switch (status) {
    case "sent":
      return "✓";
    case "delivered":
      return "✓✓";
    case "read":
      return "✓✓";
    default:
      return "";
  }
}

/* -------------------------------------------------------------------------- */
/*                              Styled Components                             */
/* -------------------------------------------------------------------------- */

const Page = styled.div`
  min-height: 100vh;
  background: #111b21;
  padding: 0;
`;

const ChatShell = styled.div`
  display: flex;
  height: 100vh;
  overflow: hidden;
  background: #0b141a;
`;

const Sidebar = styled.aside`
  width: 380px;
  min-width: 380px;
  background: #111b21;
  border-right: 1px solid #222d34;
  display: flex;
  flex-direction: column;

  @media (max-width: 900px) {
    position: absolute;
    z-index: 10;
    height: 100%;
    width: 100%;
    min-width: 100%;
    transform: translateX(${(props) => (props.$open ? "0" : "-100%")});
    transition: transform 0.25s ease;
  }
`;

const SidebarHeader = styled.div`
  padding: 16px;
  background: #202c33;
  border-bottom: 1px solid #222d34;
`;

const ProfileRow = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const ProfileMeta = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

const ProfileName = styled.div`
  color: #e9edef;
  font-size: 16px;
  font-weight: 600;
`;

const ConnectionBadge = styled.span`
  display: inline-flex;
  width: fit-content;
  padding: 4px 8px;
  border-radius: 999px;
  font-size: 12px;
  text-transform: capitalize;

  ${(props) => {
    if (props.$status === "connected") {
      return css`
        background: rgba(37, 211, 102, 0.15);
        color: #25d366;
      `;
    }

    if (props.$status === "connecting") {
      return css`
        background: rgba(255, 193, 7, 0.15);
        color: #ffc107;
      `;
    }

    return css`
      background: rgba(244, 67, 54, 0.15);
      color: #ff6b6b;
    `;
  }}
`;

const SearchWrap = styled.div`
  padding: 12px;
  background: #111b21;
  border-bottom: 1px solid #222d34;
`;

const SearchInput = styled.input`
  width: 100%;
  border: none;
  outline: none;
  background: #202c33;
  color: #e9edef;
  padding: 12px 14px;
  border-radius: 10px;
  font-size: 14px;

  &::placeholder {
    color: #8696a0;
  }
`;

const ChatList = styled.div`
  overflow-y: auto;
  flex: 1;
`;

const ChatListItem = styled.button`
  width: 100%;
  border: none;
  background: ${(props) => (props.$active ? "#202c33" : "transparent")};
  display: flex;
  align-items: center;
  gap: 12px;
  text-align: left;
  padding: 14px 16px;
  cursor: pointer;
  border-bottom: 1px solid #1f2c34;

  &:hover {
    background: #202c33;
  }
`;

const AvatarWrap = styled.div`
  position: relative;
  width: fit-content;
`;

const AvatarCircle = styled.div`
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: #2a3942;
  color: #e9edef;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 16px;
  flex-shrink: 0;
`;

const OnlineDot = styled.span`
  position: absolute;
  right: 0;
  bottom: 0;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #25d366;
  border: 2px solid #111b21;
`;

const ChatItemContent = styled.div`
  min-width: 0;
  flex: 1;
`;

const ChatItemTop = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
`;

const ChatName = styled.div`
  color: #e9edef;
  font-size: 15px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const ChatMetaTime = styled.div`
  color: #8696a0;
  font-size: 12px;
  flex-shrink: 0;
`;

const ChatItemBottom = styled.div`
  margin-top: 4px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
`;

const LastMessage = styled.div`
  color: ${(props) => (props.$typing ? "#25d366" : "#8696a0")};
  font-size: 13px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const UnreadBadge = styled.div`
  min-width: 22px;
  height: 22px;
  border-radius: 999px;
  background: #25d366;
  color: #0b141a;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 6px;
  font-size: 12px;
  font-weight: 700;
`;

const MainPanel = styled.main`
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  background: #0b141a;
`;

const TopBar = styled.div`
  min-height: 72px;
  padding: 12px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #202c33;
  border-bottom: 1px solid #222d34;
`;

const TopBarLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
`;

const MobileMenuButton = styled.button`
  display: none;
  border: none;
  background: transparent;
  color: #e9edef;
  font-size: 24px;
  cursor: pointer;

  @media (max-width: 900px) {
    display: block;
  }
`;

const SelectedChatInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
`;

const SelectedChatMeta = styled.div`
  min-width: 0;
`;

const SelectedChatName = styled.div`
  color: #e9edef;
  font-size: 16px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const SelectedChatStatus = styled.div`
  color: #8696a0;
  font-size: 13px;
  margin-top: 2px;
`;

const MessagesArea = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 20px 16px;
  background:
    linear-gradient(rgba(11, 20, 26, 0.92), rgba(11, 20, 26, 0.92)),
    radial-gradient(
      circle at top left,
      rgba(37, 211, 102, 0.08),
      transparent 30%
    ),
    radial-gradient(
      circle at bottom right,
      rgba(18, 140, 126, 0.08),
      transparent 30%
    );
`;

const MessageRow = styled.div`
  display: flex;
  justify-content: ${(props) => (props.$isMine ? "flex-end" : "flex-start")};
  margin-bottom: 10px;
`;

const MessageBubble = styled.div`
  max-width: min(70%, 680px);
  background: ${(props) => (props.$isMine ? "#005c4b" : "#202c33")};
  color: #e9edef;
  padding: 10px 12px 8px;
  border-radius: 12px;
  box-shadow: 0 1px 0 rgba(0, 0, 0, 0.12);

  @media (max-width: 768px) {
    max-width: 86%;
  }
`;

const MessageText = styled.div`
  font-size: 14px;
  line-height: 1.45;
  word-break: break-word;
`;

const MessageMeta = styled.div`
  margin-top: 6px;
  display: flex;
  justify-content: flex-end;
  gap: 6px;
  align-items: center;
`;

const MessageTime = styled.span`
  color: #b6c7cf;
  font-size: 11px;
`;

const MessageStatus = styled.span`
  color: #b6c7cf;
  font-size: 11px;
`;

const InputBar = styled.div`
  padding: 12px 16px;
  display: flex;
  align-items: center;
  gap: 12px;
  background: #202c33;
  border-top: 1px solid #222d34;

  @media (max-width: 600px) {
    padding: 10px;
    gap: 8px;
  }
`;

const ChatInput = styled.textarea`
  flex: 1;
  min-height: 24px;
  max-height: 120px;
  resize: none;
  border: none;
  outline: none;
  background: #2a3942;
  color: #e9edef;
  padding: 12px 14px;
  border-radius: 12px;
  font-size: 14px;
  font-family: inherit;

  &::placeholder {
    color: #8696a0;
  }
`;

const SendButton = styled.button`
  border: none;
  outline: none;
  background: #25d366;
  color: #0b141a;
  padding: 12px 18px;
  border-radius: 10px;
  font-weight: 700;
  cursor: pointer;

  &:hover {
    opacity: 0.95;
  }

  @media (max-width: 600px) {
    padding: 11px 14px;
  }
`;
