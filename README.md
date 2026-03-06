# WebSocket Chat Application

A real-time chat application built with Node.js, Express, Socket.IO, and MongoDB featuring user authentication, room management, and real-time messaging.

## 🚀 Quick Start

### 1. Install Dependencies
```bash
cd backend
npm install
```

### 2. Start the Server
```bash
npm start
# or for development with auto-restart:
npm run dev
```

### 3. Open Your Browser
Go to: **http://localhost:5000**

That's it! The server serves both the API and frontend files.

## 📱 How to Use

1. **Register** - Create account with username, email, password
2. **Login** - Sign in with your credentials  
3. **Create/Join Rooms** - Start or join chat rooms
4. **Chat** - Send messages, reactions, and replies in real-time!

## ⚙️ Configuration

Your `.env` file is already configured:
```env
PORT=5000
MONGO_URI=mongodb+srv://prashant:78500@coding-platform.01i4jep.mongodb.net/CHATAPP
JWT_SECRET=793b3c056b13779d219e239d65f55e30
```

## Features

### Core Features
- **User Authentication**: Register/Login with email and username
- **Room Management**: Create, join, and leave chat rooms
- **Real-time Messaging**: Instant message delivery using WebSocket
- **User Presence**: Online/offline status tracking
- **Typing Indicators**: See when users are typing
- **Message History**: Persistent message storage

### Advanced Features
- **Message Reactions**: React to messages with emojis
- **Reply to Messages**: Reply to specific messages
- **Room Member Management**: View online members and room participants
- **Private/Public Rooms**: Create private or public chat rooms
- **Search Rooms**: Find public rooms to join
- **Input Validation**: Comprehensive validation for security
- **Rate Limiting**: Prevent spam and abuse
- **Error Handling**: Robust error handling and logging

### Security Features
- **JWT Authentication**: Secure token-based authentication
- **Password Hashing**: Bcrypt password encryption
- **Input Sanitization**: XSS protection
- **CORS Configuration**: Secure cross-origin requests
- **Rate Limiting**: API rate limiting

## Tech Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **Socket.IO** - Real-time communication
- **MongoDB** - Database
- **Mongoose** - MongoDB ODM
- **JWT** - Authentication tokens
- **Bcrypt** - Password hashing
- **Winston** - Logging

### Frontend
- **HTML5** - Markup
- **CSS3** - Styling with modern features
- **Vanilla JavaScript** - Client-side logic
- **Socket.IO Client** - Real-time communication

## Installation

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (local or cloud)
- npm or yarn

### Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Install dependencies:
```bash
npm install
```

3. Create environment file:
```bash
cp .env.example .env
```

4. Configure your environment variables in `.env`:
```env
MONGO_URI=mongodb://localhost:27017/chatapp
JWT_SECRET=your_super_secret_jwt_key_here
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:3000
```

5. Start the server:
```bash
# Development mode
npm run dev

# Production mode
npm start
```

### Frontend Setup

1. Serve the frontend files using a local server:
```bash
# Using Python
python -m http.server 3000

# Using Node.js http-server
npx http-server frontend -p 3000

# Using Live Server (VS Code extension)
# Right-click on frontend/pages/login.html and select "Open with Live Server"
```

2. Open your browser and navigate to:
```
http://localhost:3000/pages/login.html
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update user profile

### Rooms
- `POST /api/rooms/create` - Create new room
- `POST /api/rooms/join/:roomId` - Join room
- `POST /api/rooms/leave/:roomId` - Leave room
- `GET /api/rooms/my-rooms` - Get user's rooms
- `GET /api/rooms/:roomId` - Get room details
- `GET /api/rooms/search/public` - Search public rooms

### Messages
- `GET /api/messages/room/:roomId` - Get room messages
- `POST /api/messages/send` - Send message
- `PUT /api/messages/:messageId` - Edit message
- `DELETE /api/messages/:messageId` - Delete message
- `POST /api/messages/:messageId/react` - Add/remove reaction

## Socket Events

### Client to Server
- `joinRoom` - Join a chat room
- `leaveRoom` - Leave a chat room
- `sendMessage` - Send a message
- `typing` - Typing indicator
- `addReaction` - Add message reaction
- `sendPrivateMessage` - Send private message

### Server to Client
- `roomJoined` - Successfully joined room
- `newMessage` - New message received
- `userJoinedRoom` - User joined room
- `userLeftRoom` - User left room
- `userOnline` - User came online
- `userOffline` - User went offline
- `userTyping` - User started typing
- `userStoppedTyping` - User stopped typing
- `messageReactionUpdated` - Message reaction updated
- `newPrivateMessage` - New private message

## Usage

### Getting Started

1. **Register**: Create a new account with username, email, and password
2. **Login**: Sign in with your credentials
3. **Dashboard**: View your joined rooms and discover public rooms
4. **Create Room**: Create a new chat room (public or private)
5. **Join Room**: Join existing public rooms or use room ID for private rooms
6. **Chat**: Start messaging in real-time!

### Chat Features

- **Send Messages**: Type and press Enter or click Send
- **Reply**: Double-click on a message to reply
- **React**: Right-click on messages to add emoji reactions
- **View Members**: Click Members button to see all room participants
- **Leave Room**: Use Leave Room button to exit

## Project Structure

```
├── backend/
│   ├── config/
│   │   ├── db.js              # Database connection
│   │   └── logger.js          # Winston logger setup
│   ├── middleware/
│   │   ├── AuthMiddleware.js  # JWT authentication
│   │   ├── errorHandler.js    # Error handling
│   │   └── validation.js      # Input validation
│   ├── models/
│   │   ├── User.js           # User model
│   │   ├── Room.js           # Room model
│   │   └── Message.js        # Message model
│   ├── Routes/
│   │   ├── authRoutes.js     # Authentication routes
│   │   ├── roomRoutes.js     # Room management routes
│   │   └── messageRoutes.js  # Message routes
│   ├── sockets/
│   │   └── socketHandler.js  # Socket.IO event handlers
│   ├── logs/                 # Log files
│   ├── app.js               # Main application file
│   ├── package.json
│   └── .env.example
├── frontend/
│   ├── css/
│   │   └── style.css        # Application styles
│   ├── js/
│   │   ├── Auth.js          # Authentication logic
│   │   ├── dashboard.js     # Dashboard functionality
│   │   └── chat.js          # Chat functionality
│   └── pages/
│       ├── login.html       # Login page
│       ├── Register.html    # Registration page
│       ├── dashboard.html   # Dashboard page
│       └── chat.html        # Chat interface
└── README.md
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the ISC License.

## Future Enhancements

- File/image sharing
- Voice/video calls
- Push notifications
- Mobile app
- Message encryption
- User roles and permissions
- Room moderation tools
- Message search
- Dark mode
- Multiple language support