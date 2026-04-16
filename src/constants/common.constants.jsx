export const currentUser = {
  id: "u1",
  name: "You",
  avatar: "Y",
};

export const initialChats = [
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

export const initialMessages = {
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
    {
      id: "m5",
      chatId: "c3",
      senderId: "u1",
      text: "Not yet, will send it in couple of mins!",
      time: "09:19 AM",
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
