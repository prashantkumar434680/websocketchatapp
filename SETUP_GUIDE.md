# 🚀 Chat Application Setup Guide

## 📋 Prerequisites

Before running the application, make sure you have:

- **Node.js** (version 14 or higher) - [Download here](https://nodejs.org/)
- **MongoDB** account (we're using MongoDB Atlas cloud database)
- **Web Browser** (Chrome, Firefox, Safari, or Edge)

## 🛠️ Step-by-Step Setup

### Step 1: Install Backend Dependencies

1. Open your terminal/command prompt
2. Navigate to the backend directory:
   ```bash
   cd backend
   ```

3. Install all required packages:
   ```bash
   npm install
   ```

### Step 2: Environment Configuration

The `.env` file is already created with your MongoDB credentials:
```env
PORT=5000
MONGO_URI=mongodb+srv://prashant:78500@coding-platform.01i4jep.mongodb.net/CHATAPP
JWT_SECRET=793b3c056b13779d219e239d65f55e30
NODE_ENV=development
CLIENT_URL=http://localhost:3000
LOG_LEVEL=info
```

### Step 3: Start the Application

**Option 1: Development Mode (Recommended)**
```bash
npm run dev
```

**Option 2: Production Mode**
```bash
npm start
```

You should see:
```
info: Server running on port 5000
MongoDB connected
```

### Step 4: Access the Application

Once the server is running, open your web browser and go to:

**🌐 Main URL: http://localhost:5000**

## 📱 How to Use the Chat App

### 1. **Register a New Account**
- Go to http://localhost:5000
- Click "Register" 
- Fill in:
  - Username (3-20 characters)
  - Email address
  - Password (minimum 6 characters with uppercase, lowercase, and number)

### 2. **Login**
- Use your email and password to login
- You'll be redirected to the dashboard

### 3. **Create or Join Rooms**
- **Create Room**: Click "Create Room" button
  - Enter room name
  - Add description (optional)
  - Choose if private or public
  - Set maximum members
- **Join Public Room**: Browse and click on public rooms
- **Join Private Room**: Get room ID from room creator

### 4. **Start Chatting**
- Click on any room to enter the chat
- Type messages and press Enter
- Double-click messages to reply
- Right-click messages to add reactions
- See who's online in the sidebar

## 🔧 Troubleshooting

### Server Won't Start
```bash
# Make sure you're in the backend directory
cd backend

# Check if dependencies are installed
npm install

# Try starting again
npm start
```

### Can't Access Frontend
1. Make sure the server shows "Server running on port 5000"
2. Check the URL: http://localhost:5000
3. Try: http://127.0.0.1:5000
4. Disable any ad blockers or firewall

### Database Connection Issues
- Check your internet connection
- Verify MongoDB Atlas credentials in `.env` file
- Make sure your IP is whitelisted in MongoDB Atlas

### Port Already in Use
If port 5000 is busy, change it in `.env`:
```env
PORT=3001
```
Then access: http://localhost:3001

## 📁 Project Structure

```
websocket/
├── backend/                 # Server-side code
│   ├── config/             # Database and logger config
│   ├── middleware/         # Authentication and validation
│   ├── models/            # Database models
│   ├── Routes/            # API endpoints
│   ├── sockets/           # WebSocket handlers
│   ├── logs/              # Log files
│   ├── .env               # Environment variables
│   ├── app.js             # Main server file
│   └── package.json       # Dependencies
├── frontend/               # Client-side code
│   ├── css/               # Styles
│   ├── js/                # JavaScript logic
│   ├── pages/             # HTML pages
│   └── index.html         # Welcome page
└── README.md              # Documentation
```

## 🌟 Features Available

✅ **User Authentication** - Register/Login with email  
✅ **Real-time Chat** - Instant messaging with WebSocket  
✅ **Room Management** - Create, join, leave rooms  
✅ **User Presence** - See who's online/offline  
✅ **Typing Indicators** - See when users are typing  
✅ **Message Reactions** - React with emojis  
✅ **Reply to Messages** - Reply to specific messages  
✅ **Private/Public Rooms** - Control room visibility  
✅ **Search Rooms** - Find public rooms to join  
✅ **Responsive Design** - Works on desktop and mobile  

## 🆘 Need Help?

If you encounter any issues:

1. **Check the terminal** for error messages
2. **Verify all steps** were followed correctly
3. **Restart the server** if needed
4. **Check browser console** for frontend errors (F12 → Console)

## 🎉 You're Ready!

Your chat application is now running! Enjoy real-time messaging with friends and colleagues.

**Remember**: Keep the terminal/command prompt open while using the app - closing it will stop the server.