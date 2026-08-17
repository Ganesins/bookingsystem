#!/bin/bash

# Event & Ticket System - Setup Script
# This script helps set up the entire development environment

set -e

echo "🚀 Event & Ticket System - Setup Script"
echo "========================================="
echo ""

# Check for Node.js
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 16+ first."
    exit 1
fi

echo "✓ Node.js $(node -v) found"

# Check for npm
if ! command -v npm &> /dev/null; then
    echo "❌ npm is not installed. Please install npm first."
    exit 1
fi

echo "✓ npm $(npm -v) found"

# Install dependencies
echo ""
echo "📦 Installing npm dependencies..."
npm install
echo "✓ Dependencies installed"

# Check for MySQL
echo ""
echo "🗄️ Checking MySQL..."
if ! command -v mysql &> /dev/null; then
    echo "⚠️  MySQL client not found. Skipping database creation."
    echo "   Please ensure MySQL Server is running and run:"
    echo "   mysql -u root -p event_ticket_system < database/mysql_setup.sql"
else
    echo "✓ MySQL client found"
    
    # Try to create database
    read -p "Create MySQL database? (y/n) " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        read -p "Enter MySQL root password: " -s mysql_pass
        echo
        
        mysql -u root -p"$mysql_pass" -e "CREATE DATABASE IF NOT EXISTS event_ticket_system;"
        mysql -u root -p"$mysql_pass" event_ticket_system < database/mysql_setup.sql
        echo "✓ MySQL database created"
    fi
fi

# Check for MongoDB
echo ""
echo "📡 Checking MongoDB..."
if ! command -v mongo &> /dev/null; then
    echo "⚠️  MongoDB client not found. Skipping MongoDB verification."
    echo "   Please ensure MongoDB Server is running at localhost:27017"
else
    echo "✓ MongoDB client found"
fi

# Create .env file
echo ""
if [ ! -f .env ]; then
    echo "📝 Creating .env file from template..."
    cp .env.example .env
    echo "✓ .env file created"
    echo ""
    echo "⚠️  Please edit .env and update database credentials"
else
    echo "ℹ️  .env file already exists"
fi

echo ""
echo "✅ Setup complete!"
echo ""
echo "📖 Next steps:"
echo "   1. Edit .env file with your database credentials"
echo "   2. Start the server: npm run dev"
echo "   3. Visit http://localhost:5000/api/health"
echo "   4. Import postman-collection.json into Postman for API testing"
echo ""
echo "Happy coding! 🎉"
