# Receipt Itemizer

A clean, modern web application for splitting restaurant bills easily and fairly. Built with Python (Flask) and JavaScript.

## Features

- **Intuitive Interface**: Modern, responsive design that works on all devices
- **Smart Bill Splitting**: Add items and assign them to specific people or everyone
- **Real-time Calculations**: Instant updates of totals and per-person amounts
- **Export Options**: Download results as JSON, CSV, or TXT files
- **Usage Tracking**: Displays how many times the app has been used
- **Mobile Optimized**: Touch-friendly interface with responsive design

## PythonAnywhere Deployment Instructions

### 1. Upload Files

Upload all files to your PythonAnywhere account in the `/home/yourusername/receipt_itemizer/` directory:

```
receipt_itemizer/
├── app.py
├── wsgi.py
├── requirements.txt
├── templates/
│   └── index.html
└── static/
    ├── style.css
    └── app.js
```

### 2. Install Dependencies

Open a Bash console on PythonAnywhere and run:

```bash
cd ~/receipt_itemizer
pip3.10 install --user -r requirements.txt
```

### 3. Configure Web App

1. Go to the **Web** tab in your PythonAnywhere dashboard
2. Click **Add a new web app**
3. Choose **Manual configuration** and **Python 3.10**
4. Set the source code directory to: `/home/yourusername/receipt_itemizer`
5. Edit the WSGI configuration file and replace its contents with:

```python
import sys
import os

# Add your project directory to sys.path
project_home = '/home/yourusername/receipt_itemizer'
if project_home not in sys.path:
    sys.path = [project_home] + sys.path

from app import app as application

if __name__ == "__main__":
    application.run()
```

6. Replace `yourusername` with your actual PythonAnywhere username

### 4. Configure Static Files

In the **Web** tab, add a static files mapping:

- **URL**: `/static/`
- **Directory**: `/home/yourusername/receipt_itemizer/static/`

### 5. Set Environment Variables (Optional)

For better security, you can set a custom secret key:

1. Go to the **Files** tab
2. Edit `/home/yourusername/.bashrc`
3. Add: `export SECRET_KEY="your-super-secret-key-here"`
4. Reload your web app

### 6. Reload and Test

1. Click **Reload** on the Web tab
2. Visit your app at `https://yourusername.pythonanywhere.com`

## Local Development

To run locally:

```bash
pip install -r requirements.txt
python app.py
```

Visit `http://localhost:5000`

## Usage

1. **Setup**: Enter a receipt name and list of people sharing the meal
2. **Add Items**: Add food items with prices and select who shared each item
3. **View Totals**: See real-time calculations of per-person amounts
4. **Export**: Download the receipt summary in your preferred format

## Technical Details

- **Backend**: Flask (Python)
- **Frontend**: Vanilla JavaScript with modern CSS
- **Storage**: Local file storage for usage counter
- **Responsive**: Mobile-first design with touch-friendly interactions

## File Structure

- `app.py` - Main Flask application with API endpoints
- `wsgi.py` - WSGI configuration for PythonAnywhere
- `templates/index.html` - Single-page application frontend
- `static/style.css` - Modern CSS with responsive design
- `static/app.js` - JavaScript for dynamic functionality
- `requirements.txt` - Python dependencies

## API Endpoints

- `GET /api/receipt` - Get current receipt data
- `POST /api/receipt/setup` - Initialize receipt with name and people
- `POST /api/receipt/reset` - Reset receipt to empty state
- `POST /api/items` - Add new item to receipt
- `DELETE /api/items/<id>` - Remove item from receipt
- `GET /api/export/{format}` - Export receipt (json/csv/txt)

## Browser Support

- Chrome/Safari (iOS/Android)
- Firefox
- Edge
- Safari (macOS)

## License

MIT License - Feel free to modify and use for your own projects!