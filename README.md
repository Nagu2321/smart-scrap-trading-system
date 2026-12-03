# Smart Scrap — VS Code setup



### Terminal 1 — backend

```bash
cd backend
..\.venv312\Scripts\python.exe server.py
python server.py
```

The API runs at `http://localhost:50001`.

### Terminal 2 — frontend

```bash
cd frontend
npm install
npm start
```

The React app opens at `http://localhost:3000`.

## Important

The uploaded files did not include the original `frontend/src/App.css`.
Copy your existing `App.css` into that location to keep the exact current UI
design. The placeholder file is only there so the project can compile before
you copy the original stylesheet.

The image prediction code is in `frontend/src/App.jsx`. It now uses exact
label matching and weighted MobileNet predictions, so a label such as
`candle` cannot be incorrectly classified as Metal because it contains the
letters `can`.

The browser downloads TensorFlow.js and MobileNet from jsDelivr when the
seller clicks “Identify image with AI”, so the prediction button needs an
internet connection.

## Demo accounts

- Admin: `admin@gmail.com` / `admin123`
- Seller: `seller@gmail.com` / `seller123`
- Buyer: `buyer@gmail.com` / `buyer123`