import os

import requests
import json

def test_external_api():
    # 1. Base URL
    base_url = "http://localhost:8000"
    
    # 2. We need a valid API Key. For testing, we'll assume there's at least one in the DB.
    # If not, this test will fail, which is fine as a manual check.
    # In a real CI/CD, we'd setup a test project and key.
    
    print("This script is for manual verification of the external API.")
    print("Please ensure the backend is running and you have generated an API key from the UI.")
    
    api_key = os.getenv("DOCUAI_API_KEY", "YOUR_API_KEY_HERE")
    
    url = f"{base_url}/api/external/chat"
    headers = {
        "X-API-KEY": api_key,
        "Content-Type": "application/json"
    }
    
    payload = {
        "message": "What information is available in this project?",
        "history": []
    }
    
    try:
        response = requests.post(url, headers=headers, json=payload)
        print(f"Status: {response.status_code}")
        if response.status_code == 200:
            print("Response:")
            print(json.dumps(response.json(), indent=2))
        else:
            print(f"Error: {response.text}")
    except Exception as e:
        print(f"Connection Error: {e}")

if __name__ == "__main__":
    test_external_api()
