import requests
import os

BASE_URL = "http://localhost:8000"
TOKEN = None # Need a token to test authenticated endpoints

def get_token():
    # Attempt to login/get token if possible, or use a dummy if dev mode doesn't check strictly
    # Since I don't have user credentials easily, I might skip this or look for an existing one.
    pass

def test_upload_and_chat():
    # This is hard without a valid token. 
    # Let's try to check the health endpoint first.
    try:
        r = requests.get(f"{BASE_URL}/")
        print(f"Health Response: {r.status_code}, {r.json()}")
    except Exception as e:
        print(f"Health Check Failed: {e}")

if __name__ == "__main__":
    test_upload_and_chat()
