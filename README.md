# 🌞 Solar Monitoring System

A comprehensive full-stack web application for monitoring solar panel energy production with real-time analytics, alerts, and beautiful visualizations.

## 📋 Features

### 🔐 Authentication System
- User registration and login with JWT authentication
- Secure password hashing with bcrypt
- Protected routes and middleware
- Profile management and password change

### 📊 Dashboard
- Real-time solar metrics (Voltage, Current, Power, Battery)
- Animated metric cards with trend indicators
- Quick statistics (Today's Energy, System Efficiency, Active Alerts)
- Responsive design with glassmorphism effects

### 📈 Live Monitoring
- Real-time data streaming (auto-refresh every 5 seconds)
- Interactive charts for power generation and battery levels
- Pause/resume monitoring functionality
- System status indicators

### 📉 Analytics
- Daily energy generation charts
- Efficiency trends analysis
- Period comparison (24h, 7d, 30d)
- Data export (CSV, JSON)
- Performance insights

### 📋 Data History
- Comprehensive data table with pagination
- Advanced filtering and search
- Column visibility controls
- Bulk operations (select, export, delete)
- Sortable columns

### 🚨 Alert System
- Real-time alert notifications
- Multiple severity levels (Critical, High, Medium, Low)
- Alert acknowledgment and resolution
- Bulk alert operations
- Email-style filtering

## 🛠️ Tech Stack

### Frontend
- **HTML5** - Semantic markup
- **CSS3** - Modern styling with animations
- **JavaScript (ES6+)** - Vanilla JS with modular architecture
- **Chart.js** - Interactive data visualizations
- **Responsive Design** - Mobile-first approach

### Backend
- **Node.js** - JavaScript runtime
- **Express.js** - Web framework
- **MongoDB** - NoSQL database
- **Mongoose** - MongoDB object modeling
- **JWT** - Authentication tokens
- **bcryptjs** - Password hashing

### Development Tools
- **Nodemon** - Auto-restart during development
- **Environment Variables** - Configuration management
- **CORS** - Cross-origin resource sharing
- **Helmet** - Security headers
- **Rate Limiting** - API protection

## 🚀 Quick Start

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (v4.4 or higher)
- npm or yarn

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd solar-monitoring-system
```

2. **Install server dependencies**
```bash
cd server
npm install
```

3. **Install client dependencies** (if using package.json for client)
```bash
cd ../client
npm install
```

4. **Set up environment variables**
```bash
cd ../server
cp .env.example .env
```

Edit the `.env` file with your configuration:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/solar_monitoring
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRE=7d
FRONTEND_URL=http://localhost:3000
```

5. **Start MongoDB**
```bash
# On macOS with Homebrew
brew services start mongodb-community

# On Windows
net start MongoDB

# On Linux
sudo systemctl start mongod
```

6. **Start the application**
```bash
# Start the server
cd server
npm run dev

# The application will be available at:
# Frontend: http://localhost:3000
# Backend API: http://localhost:5000
```

## 📁 Project Structure

```
solar-monitoring-system/
├── client/                     # Frontend application
│   ├── pages/                  # HTML pages
│   ├── css/                    # Stylesheets
│   │   ├── style.css          # Main styles
│   │   ├── auth.css           # Authentication styles
│   │   ├── dashboard.css      # Dashboard styles
│   │   ├── monitoring.css     # Live monitoring styles
│   │   ├── analytics.css      # Analytics styles
│   │   ├── history.css        # Data history styles
│   │   └── alerts.css         # Alert system styles
│   ├── js/                     # JavaScript modules
│   │   ├── auth.js            # Authentication logic
│   │   ├── dashboard.js       # Dashboard functionality
│   │   ├── monitoring.js      # Live monitoring
│   │   ├── analytics.js       # Analytics features
│   │   ├── history.js         # Data history
│   │   ├── alerts.js          # Alert system
│   │   └── main.js            # Main application
│   ├── assets/                 # Static assets
│   └── index.html              # Main HTML file
├── server/                     # Backend application
│   ├── config/                 # Configuration files
│   │   └── database.js         # Database connection
│   ├── middleware/             # Express middleware
│   │   ├── auth.js            # Authentication middleware
│   │   └── errorHandler.js    # Error handling
│   ├── models/                 # Mongoose models
│   │   ├── User.js            # User model
│   │   ├── SolarData.js       # Solar data model
│   │   └── Alert.js           # Alert model
│   ├── routes/                 # API routes
│   │   ├── auth.js            # Authentication routes
│   │   ├── data.js            # Solar data routes
│   │   └── alerts.js          # Alert routes
│   ├── .env                    # Environment variables
│   ├── .env.example            # Environment template
│   ├── package.json            # Server dependencies
│   └── server.js               # Server entry point
└── README.md                   # This file
```

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/update-profile` - Update profile
- `POST /api/auth/change-password` - Change password

### Solar Data
- `GET /api/data/live` - Get latest solar data
- `POST /api/data/add` - Add new data reading
- `GET /api/data/history` - Get historical data
- `GET /api/data/daily-stats` - Get daily statistics
- `GET /api/data/monthly-stats` - Get monthly statistics
- `GET /api/data/chart-data` - Get chart data
- `POST /api/data/simulate` - Generate simulated data

### Alerts
- `GET /api/alerts` - Get all alerts
- `GET /api/alerts/active` - Get active alerts
- `GET /api/alerts/stats` - Get alert statistics
- `POST /api/alerts` - Create new alert
- `PUT /api/alerts/:id/acknowledge` - Acknowledge alert
- `PUT /api/alerts/:id/resolve` - Resolve alert
- `DELETE /api/alerts/:id` - Delete alert
- `PUT /api/alerts/bulk-acknowledge` - Bulk acknowledge
- `PUT /api/alerts/bulk-resolve` - Bulk resolve

## 🎨 Design System

### Color Palette
- **Solar Yellow**: `#FFC107` (Primary)
- **Dark Blue**: `#0A2540` (Background)
- **Soft White**: `#F4F6F8` (Text)
- **Status Green**: `#34A853` (Success)
- **Status Red**: `#EA4335` (Error)

### Typography
- **Font Family**: Inter, sans-serif
- **Font Sizes**: 0.75rem to 2.25rem
- **Font Weights**: 300 (Light) to 700 (Bold)

### Animations
- Smooth transitions (150ms - 350ms)
- Hover effects and micro-interactions
- Loading animations
- Chart animations on load

## 🔒 Security Features

- JWT token-based authentication
- Password hashing with bcrypt
- Rate limiting on API endpoints
- CORS configuration
- Security headers with Helmet
- Input validation and sanitization
- Protected routes middleware

## 📱 Responsive Design

The application is fully responsive and works on:
- **Desktop** (1024px and above)
- **Tablet** (768px - 1023px)
- **Mobile** (320px - 767px)

### Breakpoints
- Mobile: `max-width: 767px`
- Tablet: `768px - 1023px`
- Desktop: `1024px and above`

## 🎯 Key Features

### Real-time Updates
- Auto-refresh dashboard every 30 seconds
- Live monitoring updates every 5 seconds
- Real-time alert notifications
- WebSocket-style polling implementation

### Data Visualization
- Interactive Chart.js graphs
- Animated metric cards
- Progress bars and indicators
- Trend analysis with visual feedback

### User Experience
- Glassmorphism design
- Smooth animations and transitions
- Loading states and error handling
- Keyboard shortcuts support
- Toast notifications

### Performance
- Debounced search functionality
- Throttled resize handlers
- Optimized chart updates
- Efficient DOM manipulation

## 🧪 Testing

### Manual Testing
1. **Authentication Flow**
   - Register new user
   - Login with valid credentials
   - Test protected routes
   - Logout functionality

2. **Dashboard Functionality**
   - Verify metric cards update
   - Check trend indicators
   - Test navigation between pages

3. **Live Monitoring**
   - Start/stop monitoring
   - Verify chart updates
   - Test pause/resume functionality

4. **Data Management**
   - Add new data readings
   - Filter and search history
   - Export data functionality

5. **Alert System**
   - Create and acknowledge alerts
   - Test bulk operations
   - Verify alert notifications

## 🚀 Deployment

### Development
```bash
cd server
npm run dev
```

### Production
```bash
cd server
npm start
```

### Environment Variables
```env
NODE_ENV=production
PORT=5000
MONGODB_URI=mongodb://your-production-db
JWT_SECRET=your-production-secret
FRONTEND_URL=https://your-domain.com
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Chart.js** - For beautiful data visualizations
- **Express.js** - For the robust backend framework
- **MongoDB** - For the flexible database solution
- **Inter Font** - For the modern typography

## 📞 Support

If you have any questions or issues, please:
1. Check the documentation
2. Search existing issues
3. Create a new issue with detailed information
4. Contact the development team

---

**Built with ❤️ for solar energy monitoring**
