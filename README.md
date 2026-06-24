# ConnectHub - Full-Stack Messaging App

A real-time messaging application inspired by WeChat, built with React, Express, Socket.io, and MongoDB.

## Features

- **User Authentication** - Register/login with username/email
- **Real-time Messaging** - One-on-one and group chats via Socket.io
- **Read Receipts** - See when messages are read
- **Typing Indicators** - See when someone is typing
- **Emoji Support** - Built-in emoji picker
- **Contacts & Friends** - Add/remove friends, accept/reject requests
- **Group Chats** - Create groups, add/remove members
- **Online Status** - Green dot indicator for online users
- **Dark Mode** - Toggle between light and dark themes
- **Message Search** - Search through conversation history
- **Profile Management** - Edit display name and bio

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, Vite, React Router v6 |
| Backend | Node.js, Express.js |
| Real-time | Socket.io |
| Database | MongoDB (Mongoose ODM) |
| Auth | JWT (JSON Web Tokens) |
| Icons | React Icons (Feather) |
| State | Context API |

## Custom Color Scheme

- Primary: `#5B7FFF` (vibrant blue)
- Secondary: `#F0F4FF` (light blue tint)
- Accent: `#FF6B6B` (notifications/badges)
- Background: `#F8F9FC`
- Text: `#1A1A2E` (primary), `#6B7280` (secondary)

## Project Structure

```
wechat/
├── server/                    # Backend
│   ├── config/db.js          # MongoDB connection
│   ├── controllers/          # Route handlers
│   │   ├── authController.js
│   │   ├── userController.js
│   │   ├── conversationController.js
│   │   ├── messageController.js
│   │   ├── friendController.js
│   │   └── groupController.js
│   ├── middleware/auth.js    # JWT auth middleware
│   ├── models/               # Mongoose schemas
│   │   ├── User.js
│   │   ├── Message.js
│   │   ├── Conversation.js
│   │   └── FriendRequest.js
│   ├── routes/               # API routes
│   ├── socket/index.js      # Socket.io event handlers
│   ├── uploads/             # File uploads directory
│   ├── .env                 # Environment variables
│   └── server.js            # Entry point
│
├── client/                   # Frontend
│   ├── src/
│   │   ├── components/      # Reusable components
│   │   │   ├── Chat/        # MessageBubble, ChatInput
│   │   │   ├── ChatList/    # ChatList, NewChatModal
│   │   │   └── Common/      # BottomNav, Toast, LoadingScreen
│   │   ├── context/         # React Context providers
│   │   │   ├── AuthContext.jsx
│   │   │   ├── ThemeContext.jsx
│   │   │   └── SocketContext.jsx
│   │   ├── pages/           # Route pages
│   │   ├── styles/          # CSS styles
│   │   └── utils/           # Helper functions
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
│
└── README.md
```

## Database Schema

### User
```
{
  _id: ObjectId,
  phone: String (unique, sparse),
  email: String (unique, sparse),
  username: String (unique, required),
  displayName: String (required),
  password: String (hashed),
  avatar: String (URL),
  status: 'online' | 'offline' | 'away',
  bio: String (max 150),
  friends: [ObjectId(User)],
  blockedUsers: [ObjectId(User)],
  isVerified: Boolean
}
```

### Message
```
{
  _id: ObjectId,
  conversation: ObjectId(Conversation),
  sender: ObjectId(User),
  content: String,
  messageType: 'text' | 'image' | 'file' | 'system',
  fileUrl: String,
  readBy: [{ user: ObjectId, readAt: Date }],
  replyTo: ObjectId(Message)
}
```

### Conversation
```
{
  _id: ObjectId,
  participants: [ObjectId(User)],
  isGroup: Boolean,
  groupName: String,
  groupAdmin: ObjectId(User),
  lastMessage: ObjectId(Message),
  lastMessageAt: Date
}
```

### FriendRequest
```
{
  _id: ObjectId,
  sender: ObjectId(User),
  recipient: ObjectId(User),
  status: 'pending' | 'accepted' | 'rejected' | 'blocked'
}
```

## API Endpoints

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login user |
| POST | `/api/auth/send-otp` | Send OTP for verification |
| POST | `/api/auth/verify-otp` | Verify OTP |
| GET | `/api/auth/me` | Get current user |

### Users
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users/search?query=` | Search users |
| GET | `/api/users/:userId` | Get user profile |
| PUT | `/api/users/profile` | Update profile |
| PUT | `/api/users/status` | Update online status |

### Conversations
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/conversations` | Get all conversations |
| GET | `/api/conversations/:id` | Get single conversation |
| POST | `/api/conversations` | Create or get existing conversation |
| DELETE | `/api/conversations/:id` | Delete conversation |

### Messages
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/messages/:conversationId` | Get messages (paginated) |
| POST | `/api/messages` | Send a message |
| PUT | `/api/messages/read` | Mark messages as read |
| GET | `/api/messages/search?query=` | Search messages |

### Friends
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/friends` | Get friends list |
| GET | `/api/friends/requests` | Get pending requests |
| POST | `/api/friends/request` | Send friend request |
| PUT | `/api/friends/request` | Accept/reject request |
| DELETE | `/api/friends/:friendId` | Remove friend |
| POST | `/api/friends/block/:userId` | Block user |
| POST | `/api/friends/unblock/:userId` | Unblock user |
| GET | `/api/friends/blocked` | Get blocked users |

### Groups
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/groups` | Create group |
| POST | `/api/groups/members` | Add members |
| PUT | `/api/groups/:conversationId` | Update group info |
| DELETE | `/api/groups/:conversationId/members/:userId` | Remove member |
| POST | `/api/groups/:conversationId/leave` | Leave group |

### Health
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Server health check |

## Installation & Setup

### Prerequisites
- Node.js >= 18
- npm >= 9

### Quick Start (No MongoDB Required)

The app uses `mongodb-memory-server` by default, which runs an in-memory MongoDB automatically. No separate MongoDB installation needed.

```bash
# 1. Install server dependencies
cd server
npm install

# 2. Start the backend server
node server.js
# Server runs on http://localhost:5000

# 3. In a new terminal, install and start the frontend
cd client
npm install
npm run dev
# Client runs on http://localhost:3000
```

### Using External MongoDB (Optional)

To use your own MongoDB instance:

1. Install MongoDB locally or use MongoDB Atlas
2. Edit `server/.env` and uncomment `MONGODB_URI`:
   ```
   MONGODB_URI=mongodb://localhost:27017/chat-app
   ```
3. Restart the server

## Socket.io Events

### Client → Server
| Event | Data | Description |
|-------|------|-------------|
| `conversation:join` | `{ conversationId }` | Join a conversation room |
| `message:send` | `{ conversationId, content, messageType }` | Send a message |
| `message:typing` | `{ conversationId, isTyping }` | Typing indicator |
| `message:read` | `{ conversationId }` | Mark messages as read |
| `friend:request` | `{ recipientId }` | Send friend request |

### Server → Client
| Event | Data | Description |
|-------|------|-------------|
| `message:new` | `message` | New message received |
| `message:typing` | `{ conversationId, userId, typing }` | User typing status |
| `message:read-receipt` | `{ conversationId, userId, readAt }` | Read receipt update |
| `user:status` | `{ userId, status }` | User online/offline |
| `friend:request-received` | `{ from }` | Incoming friend request |

## Modular Architecture

The codebase is structured to easily add new features:

- **Context API** - Global state is managed through contexts in `client/src/context/`. Add new contexts for new features.
- **Modular Components** - Each feature has its own directory under `components/`.
- **RESTful Controllers** - Backend logic is separated into controllers by domain.
- **Socket Events** - Socket.io handlers are organized in `server/socket/index.js`, ready to extend.
- **Discover Page** - A placeholder Discover tab is ready for adding Moments, Stories, or other social features.

## Future Enhancements

- Push notifications
- Voice messages
- Image/video sharing with gallery preview
- Voice/video calls
- Stories/Status updates
- End-to-end encryption
- Message reactions
- File sharing
- Location sharing
