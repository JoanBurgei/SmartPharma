import requests
from django.conf import settings
import base64
from datetime import datetime
from zoneinfo import ZoneInfo


def get_access_token():
    if settings.MPESA_ENVIRONMENT == "sandbox":
        base_url = "https://sandbox.safaricom.co.ke"
    else:
        base_url = "https://api.safaricom.co.ke"

    url = f"{base_url}/oauth/v1/generate?grant_type=client_credentials"

    response = requests.get(
        url,
        auth=(
            settings.MPESA_CONSUMER_KEY,
            settings.MPESA_CONSUMER_SECRET_KEY
        ),
        timeout=30
    )

    response.raise_for_status()

    data = response.json()
    return data["access_token"]

def initiate_stk_push(phone_number, amount, account_reference, callback_url):
    access_token = get_access_token()

    shortcode = settings.MPESA_EXPRESS_SHORTCODE
    passkey = settings.MPESA_PASSKEY

    timestamp = datetime.now(
        ZoneInfo("Africa/Nairobi")
    ).strftime("%Y%m%d%H%M%S")

    password_string = f"{shortcode}{passkey}{timestamp}"

    password = base64.b64encode(
        password_string.encode()
    ).decode()

    # Convert Kenyan phone numbers to 254 format
    phone_number = phone_number.replace("+", "").replace(" ", "")

    if phone_number.startswith("0"):
        phone_number = "254" + phone_number[1:]

    if not phone_number.startswith("254") or len(phone_number) != 12:
        raise ValueError("Enter a valid Kenyan phone number.")

    if not isinstance(amount, int) or amount <= 0:
        raise ValueError("Amount must be a positive whole number.")

    if not callback_url.startswith("https://"):
        raise ValueError("Callback URL must use HTTPS.")

    transaction_type = (
        "CustomerBuyGoodsOnline"
        if settings.MPESA_SHORTCODE_TYPE == "till_number"
        else "CustomerPayBillOnline"
    )

    if settings.MPESA_ENVIRONMENT == "sandbox":
        base_url = "https://sandbox.safaricom.co.ke"
    else:
        base_url = "https://api.safaricom.co.ke"
        url = f"{base_url}/mpesa/stkpush/v1/processrequest"

    headers = {
        "Authorization": f"Bearer {access_token}",
        "Content-Type": "application/json"
    }

    payload = {
        "BusinessShortCode": shortcode,
        "Password": password,
        "Timestamp": timestamp,
        "TransactionType": transaction_type,
        "Amount": amount,
        "PartyA": phone_number,
        "PartyB": shortcode,
        "PhoneNumber": phone_number,
        "CallBackURL": callback_url,
        "AccountReference": account_reference,
        "TransactionDesc": "SmartPharma Payment"
    }

    response = requests.post(
        url,
        json=payload,
        headers=headers,
        timeout=30
    )

    response.raise_for_status()
    return response.json()