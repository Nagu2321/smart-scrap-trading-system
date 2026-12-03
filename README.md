# smart-scrap-trading-system
AI-powered scrap management platform using MobileNetV2 for waste classification, price estimation, seller-buyer bidding, and pickup scheduling.AI-powered scrap management platform using MobileNetV2 for waste classification, price estimation, seller-buyer bidding, and pickup scheduling.
♻️ Smart Scrap Management and Trading System using AI and Machine Learning

📌 Project Overview

Smart Scrap Management and Trading System is an AI-powered web application designed to make scrap management and trading easier, smarter, and more efficient.

The system uses Artificial Intelligence and Machine Learning to identify different types of waste from uploaded images, estimate scrap prices, and connect sellers with potential buyers.

It provides a digital platform where sellers list recyclable materials, buyers browse available scrap, place bids, and schedule pickups.

🎯 Objectives

- Automate waste identification using AI.
- Estimate scrap prices based on waste categories.
- Connect waste sellers with interested buyers.
- Simplify scrap trading through an online bidding system.
- Encourage recycling and reduce improper waste disposal.

✨ Key Features

1. User Authentication

- User registration and login.
- Separate seller and buyer functionalities.

2. AI-Based Waste Classification

- Upload waste images.
- Identify waste categories using a pretrained MobileNetV2 model.
- Display classification results with category percentages.

3. Scrap Price Estimation

- Estimate scrap prices based on identified waste categories.
- Use predefined reference rates for price calculation.

4. Seller Module

- Upload waste images.
- View classification and estimated prices.
- Add waste materials to listings.
- Accept or reject buyer bids.
- Access an AI assistant for guidance on selling scrap.

5. Buyer Module

- Browse available scrap materials.
- View waste details and estimated prices.
- Place bids on listed materials.
- Schedule waste pickups.
- Submit feedback.

🛠️ Technologies Used

Technology| Purpose
React.js| Frontend development
Python| Backend development
MongoDB| Database
TensorFlow| Deep learning
MobileNetV2| Image classification
NumPy| Numerical operations
Pandas| Data processing
Scikit-learn| Machine learning

🔄 System Workflow

1. User registers and logs in.
2. Seller uploads a waste image.
3. AI model identifies the waste category.
4. System displays classification percentages.
5. System estimates the scrap price.
6. Seller lists the waste material.
7. Buyer browses available listings.
8. Buyer places a bid.
9. Seller accepts or rejects the bid.
10. Buyer schedules waste pickup.
11. Feedback is submitted after completion.

🧠 AI Model

The project uses MobileNetV2, a pretrained deep learning model, for image classification.

The model processes uploaded images and predicts their categories. The classification results help the system identify the major waste category and display prediction percentages.

🗄️ Database

MongoDB stores application data, including:

- User registration details.
- Seller information.
- Buyer information.
- Waste listings.
- Bidding information.
- Pickup scheduling details.
- Feedback records.

📂 Project Structure

Smart-Scrap-Management/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── App.js
│   │   └── index.js
│   └── package.json
│
├── backend/
│   ├── server.py
│   ├── waste_prediction.py
│   └── requirements.txt
│
├── README.md
└── .gitignore

Adjust the folder structure to match your actual project files.

⚙️ Installation and Setup

Prerequisites

- Python 3.12
- Node.js and npm
- MongoDB
- Visual Studio Code

1. Clone the Repository

git clone YOUR_GITHUB_REPOSITORY_URL

cd Smart-Scrap-Management

2. Backend Setup

Open the backend folder:

cd backend

Create a virtual environment:

python -m venv .venv

Activate it on Windows:

.venv\Scripts\activate

Install dependencies:

pip install -r requirements.txt

Run the backend:

python server.py

3. Frontend Setup

Open another terminal:

cd frontend

Install dependencies:

npm install

Start the React application:

npm start

🚀 Future Enhancements

- Improve waste classification using a custom-trained dataset.
- Integrate real-time ♻️ Smart Scrap Management and Trading System using AI and Machine Learning

📌 Project Overview

Smart Scrap Management and Trading System is an AI-powered web application designed to make scrap management and trading easier, smarter, and more efficient.

The system uses Artificial Intelligence and Machine Learning to identify different types of waste from uploaded images, estimate scrap prices, and connect sellers with potential buyers.

It provides a digital platform where sellers list recyclable materials, buyers browse available scrap, place bids, and schedule pickups.

🎯 Objectives

- Automate waste identification using AI.
- Estimate scrap prices based on waste categories.
- Connect waste sellers with interested buyers.
- Simplify scrap trading through an online bidding system.
- Encourage recycling and reduce improper waste disposal.

✨ Key Features

1. User Authentication

- User registration and login.
- Separate seller and buyer functionalities.

2. AI-Based Waste Classification

- Upload waste images.
- Identify waste categories using a pretrained MobileNetV2 model.
- Display classification results with category percentages.

3. Scrap Price Estimation

- Estimate scrap prices based on identified waste categories.
- Use predefined reference rates for price calculation.

4. Seller Module

- Upload waste images.
- View classification and estimated prices.
- Add waste materials to listings.
- Accept or reject buyer bids.
- Access an AI assistant for guidance on selling scrap.

5. Buyer Module

- Browse available scrap materials.
- View waste details and estimated prices.
- Place bids on listed materials.
- Schedule waste pickups.
- Submit feedback.

🛠️ Technologies Used

Technology| Purpose
React.js| Frontend development
Python| Backend development
MongoDB| Database
TensorFlow| Deep learning
MobileNetV2| Image classification
NumPy| Numerical operations
Pandas| Data processing
Scikit-learn| Machine learning

🔄 System Workflow

1. User registers and logs in.
2. Seller uploads a waste image.
3. AI model identifies the waste category.
4. System displays classification percentages.
5. System estimates the scrap price.
6. Seller lists the waste material.
7. Buyer browses available listings.
8. Buyer places a bid.
9. Seller accepts or rejects the bid.
10. Buyer schedules waste pickup.
11. Feedback is submitted after completion.

🧠 AI Model

The project uses MobileNetV2, a pretrained deep learning model, for image classification.

The model processes uploaded images and predicts their categories. The classification results help the system identify the major waste category and display prediction percentages.

🗄️ Database

MongoDB stores application data, including:

- User registration details.
- Seller information.
- Buyer information.
- Waste listings.
- Bidding information.
- Pickup scheduling details.
- Feedback records.

📂 Project Structure

Smart-Scrap-Management/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── App.js
│   │   └── index.js
│   └── package.json
│
├── backend/
│   ├── server.py
│   ├── waste_prediction.py
│   └── requirements.txt
│
├── README.md
└── .gitignore

⚙️ Installation and Setup

Prerequisites

- Python 3.12
- Node.js and npm
- MongoDB
- Visual Studio Code

1. Clone the Repository

git clone YOUR_GITHUB_REPOSITORY_URL

cd Smart-Scrap-Management

2. Backend Setup

Open the backend folder:

-cd backend
Create a virtual environment:
-python -m venv .venv
Activate it on Windows:
.venv\Scripts\activate
Install dependencies:
-pip install -r requirements.txt
Run the backend:
-python server.py

3. Frontend Setup
Open another terminal:
-cd frontend
-npm install
-npm start
