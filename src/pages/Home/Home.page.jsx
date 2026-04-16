import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  currentUser,
  initialChats,
  initialMessages,
} from "../../constants/common.constants";
import { formatTime, renderStatus } from "../../utils/utils";
import styled, { css } from "styled-components";

export default function WhatsAppChatPage() {
  const [chats, setChats] = useState(initialChats);

  const [messagesByChat, setMessagesByChat] = useState(initialMessages);
  console.log("abdul chats", messagesByChat);
  const [selectedChatId, setSelectedChatId] = useState(
    initialChats[0]?.id || null,
  );
  const [messageInput, setMessageInput] = useState("");
  const [searchText, setSearchText] = useState("");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const messageListRef = useRef(null);

  //   useEffect(() => {
  //     if (!selectedChatId) return;

  //     setChats((prev) =>
  //       prev.map((chat) =>
  //         chat.id === selectedChatId
  //           ? {
  //               ...chat,
  //               unreadCount: 0,
  //               typing: false,
  //             }
  //           : chat,
  //       ),
  //     );
  //   }, [selectedChatId]);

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
              typing: false,
            }
          : chat,
      ),
    );

    setMessageInput("");
  };

  const handleInputChange = (event) => {
    const value = event.target.value;
    setMessageInput(value);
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
                <ConnectionBadge $status="connected">UI Only</ConnectionBadge>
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
                      selectedChat.typing ? "typing..." : selectedChat.online ?
                      "online" : "last seen recently"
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
  box-sizing: border-box;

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
