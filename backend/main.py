from flask import Flask, request, jsonify
from flask_cors import CORS
import storage

app = Flask(__name__)
CORS(app)  # Allows the browser (a different "origin") to talk to this server


@app.route("/companies", methods=["GET"])
def list_companies():
    companies = storage.get_all_companies()
    return jsonify(companies)


@app.route("/companies", methods=["POST"])
def create_company():
    data = request.get_json()
    name = data.get("name", "").strip()

    if not name:
        return jsonify({"error": "Company name is required"}), 400

    company = storage.add_company(name)
    return jsonify(company), 201


if __name__ == "__main__":
    app.run(debug=True, port=5000)
