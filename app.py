from flask import Flask, request, render_template, jsonify, send_file
import os
import json
from datetime import datetime
import io
import csv
import pickle

app = Flask(__name__)

# Configuration
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'receipt_itemizer_secret_key_2025')
app.config['DEBUG'] = os.environ.get('FLASK_DEBUG', 'False').lower() == 'true'

# For PythonAnywhere, ensure usage counter file is in a writable location
if 'pythonanywhere' in os.environ.get('SERVER_SOFTWARE', '').lower():
    USAGE_COUNTER_FILE = os.path.expanduser("~/usage_counter.pkl")
else:
    USAGE_COUNTER_FILE = "usage_counter.pkl"

def load_usage_counter():
    try:
        with open(USAGE_COUNTER_FILE, 'rb') as f:
            return pickle.load(f)
    except (FileNotFoundError, pickle.PickleError):
        return 0

def save_usage_counter(count):
    try:
        with open(USAGE_COUNTER_FILE, 'wb') as f:
            pickle.dump(count, f)
    except Exception as e:
        print(f"Error saving usage counter: {e}")

def increment_usage_counter():
    count = load_usage_counter()
    count += 1
    save_usage_counter(count)
    return count

class ReceiptItemizer:
    def __init__(self):
        self.reset()

    def reset(self):
        self.receipt_name = ""
        self.items = []
        self.people = []
        self.created_at = datetime.now().isoformat()

    def set_receipt_info(self, name, people):
        self.receipt_name = name.strip()
        self.people = [person.strip().title() for person in people if person.strip()]
        return True

    def add_item(self, name, price, shared_by=None):
        if not name.strip():
            return {"success": False, "error": "Item name cannot be empty"}

        try:
            price = float(price)
            if price <= 0:
                return {"success": False, "error": "Price must be greater than 0"}
        except (ValueError, TypeError):
            return {"success": False, "error": "Invalid price format"}

        if shared_by is None:
            shared_by = self.people.copy()
        else:
            # Validate that all people in shared_by exist in self.people
            invalid_people = [person for person in shared_by if person not in self.people]
            if invalid_people:
                return {"success": False, "error": f"Unknown people: {', '.join(invalid_people)}"}

        if not shared_by:
            return {"success": False, "error": "At least one person must be assigned to the item"}

        item = {
            "id": len(self.items) + 1,
            "name": name.strip(),
            "price": price,
            "shared_by": shared_by,
            "price_per_person": price / len(shared_by)
        }

        self.items.append(item)
        return {"success": True, "item": item}

    def remove_item(self, item_id):
        try:
            item_id = int(item_id)
            for i, item in enumerate(self.items):
                if item["id"] == item_id:
                    removed_item = self.items.pop(i)
                    return {"success": True, "removed_item": removed_item}
            return {"success": False, "error": "Item not found"}
        except (ValueError, TypeError):
            return {"success": False, "error": "Invalid item ID"}

    def calculate_totals(self):
        total = sum(item["price"] for item in self.items)

        person_totals = {person: 0 for person in self.people}
        for item in self.items:
            for person in item["shared_by"]:
                person_totals[person] += item["price_per_person"]

        return {
            "total": total,
            "person_totals": person_totals,
            "item_count": len(self.items)
        }

    def get_receipt_data(self):
        totals = self.calculate_totals()
        return {
            "receipt_name": self.receipt_name,
            "people": self.people,
            "items": self.items,
            "totals": totals,
            "created_at": self.created_at
        }

    def export_to_dict(self):
        return self.get_receipt_data()

# Global receipt manager
receipt = ReceiptItemizer()

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/receipt", methods=["GET"])
def get_receipt():
    data = receipt.get_receipt_data()
    data["usage_count"] = load_usage_counter()
    return jsonify(data)

@app.route("/api/receipt/reset", methods=["POST"])
def reset_receipt():
    receipt.reset()
    return jsonify({"success": True, "message": "Receipt reset successfully"})

@app.route("/api/receipt/setup", methods=["POST"])
def setup_receipt():
    data = request.get_json()

    if not data:
        return jsonify({"success": False, "error": "No data provided"}), 400

    name = data.get("name", "").strip()
    people_input = data.get("people", "")

    if not name:
        return jsonify({"success": False, "error": "Receipt name is required"}), 400

    if isinstance(people_input, str):
        people = [p.strip() for p in people_input.split(",") if p.strip()]
    elif isinstance(people_input, list):
        people = [str(p).strip() for p in people_input if str(p).strip()]
    else:
        people = []

    if not people:
        return jsonify({"success": False, "error": "At least one person is required"}), 400

    receipt.set_receipt_info(name, people)
    usage_count = increment_usage_counter()
    data = receipt.get_receipt_data()
    data["usage_count"] = usage_count
    return jsonify({"success": True, "data": data})

@app.route("/api/items", methods=["POST"])
def add_item():
    data = request.get_json()

    if not data:
        return jsonify({"success": False, "error": "No data provided"}), 400

    name = data.get("name", "").strip()
    price = data.get("price")
    shared_by = data.get("shared_by")

    if shared_by == "all" or shared_by is None:
        shared_by = None
    elif isinstance(shared_by, str):
        shared_by = [p.strip() for p in shared_by.split(",") if p.strip()]
    elif not isinstance(shared_by, list):
        shared_by = None

    result = receipt.add_item(name, price, shared_by)

    if result["success"]:
        return jsonify(result)
    else:
        return jsonify(result), 400

@app.route("/api/items/<int:item_id>", methods=["DELETE"])
def remove_item(item_id):
    result = receipt.remove_item(item_id)

    if result["success"]:
        return jsonify(result)
    else:
        return jsonify(result), 400

@app.route("/api/export/json")
def export_json():
    data = receipt.export_to_dict()

    output = io.StringIO()
    json.dump(data, output, indent=2)
    output.seek(0)

    return send_file(
        io.BytesIO(output.getvalue().encode()),
        mimetype="application/json",
        as_attachment=True,
        download_name=f"{receipt.receipt_name or 'receipt'}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
    )

@app.route("/api/export/csv")
def export_csv():
    data = receipt.get_receipt_data()

    output = io.StringIO()
    writer = csv.writer(output)

    # Write header
    writer.writerow(["Receipt Name", data["receipt_name"]])
    writer.writerow(["Date", data["created_at"]])
    writer.writerow([])

    # Write items
    writer.writerow(["Item Name", "Price", "Shared By", "Price Per Person"])
    for item in data["items"]:
        writer.writerow([
            item["name"],
            f"£{item['price']:.2f}",
            ", ".join(item["shared_by"]),
            f"£{item['price_per_person']:.2f}"
        ])

    writer.writerow([])
    writer.writerow(["Total", f"£{data['totals']['total']:.2f}"])
    writer.writerow([])

    # Write person totals
    writer.writerow(["Person", "Amount Owed"])
    for person, amount in data["totals"]["person_totals"].items():
        writer.writerow([person, f"£{amount:.2f}"])

    output.seek(0)

    return send_file(
        io.BytesIO(output.getvalue().encode()),
        mimetype="text/csv",
        as_attachment=True,
        download_name=f"{receipt.receipt_name or 'receipt'}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"
    )

@app.route("/api/export/txt")
def export_txt():
    data = receipt.get_receipt_data()

    output = []
    output.append(f"RECEIPT: {data['receipt_name']}")
    output.append(f"Date: {data['created_at']}")
    output.append("=" * 50)
    output.append("")

    output.append("ITEMS:")
    for item in data["items"]:
        output.append(f"  • {item['name']}: £{item['price']:.2f}")
        output.append(f"    Shared by: {', '.join(item['shared_by'])}")
        output.append(f"    Per person: £{item['price_per_person']:.2f}")
        output.append("")

    output.append("=" * 50)
    output.append(f"TOTAL: £{data['totals']['total']:.2f}")
    output.append("")

    output.append("AMOUNT OWED PER PERSON:")
    for person, amount in data["totals"]["person_totals"].items():
        output.append(f"  {person}: £{amount:.2f}")

    text_content = "\n".join(output)

    return send_file(
        io.BytesIO(text_content.encode()),
        mimetype="text/plain",
        as_attachment=True,
        download_name=f"{receipt.receipt_name or 'receipt'}_{datetime.now().strftime('%Y%m%d_%H%M%S')}.txt"
    )

if __name__ == "__main__":
    # Only run in debug mode locally, not in production
    debug_mode = os.environ.get('FLASK_DEBUG', 'True').lower() == 'true'
    app.run(debug=debug_mode, host="0.0.0.0", port=5000)