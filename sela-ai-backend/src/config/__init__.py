import os

OTA_URL = os.getenv("SELA_OTA_URL", "https://api.tenclass.net/xiaozhi/ota")
DEFAULT_MAC_ADDR = os.getenv("SELA_DEFAULT_MAC_ADDR", "00:00:00:00:00:dd")
COACH_MAC_ADDR = os.getenv("SELA_COACH_MAC_ADDR", "00:00:00:00:00:ee")
PORT = int(os.getenv("PORT", "51000"))

SELA_ENGLISH_ROLES = [
    {
        "id": "sela-teacher",
        "name": "Sela AI (English Teacher)",
        "subtitle": "Default English Voice Teacher",
        "description": "Natural real-time English voice teacher for pronunciation, campus speaking, and daily fluency.",
        "macAddress": DEFAULT_MAC_ADDR,
        "language": "en",
        "isDefault": True,
    },
    {
        "id": "sela-coach",
        "name": "Sela AI (Curious Q&A Partner)",
        "subtitle": "Interactive English Q&A",
        "description": "Curious English conversation partner for spontaneous questions, career interviews, and campus dialogue.",
        "macAddress": COACH_MAC_ADDR,
        "language": "en",
        "isDefault": False,
    },
    {
        "id": "custom",
        "name": "Custom Role (Teacher Device MAC)",
        "subtitle": "Custom Device Binding",
        "description": "Connect your own dedicated English Teacher device MAC address.",
        "macAddress": "",
        "language": "en",
        "isDefault": False,
        "requiresCustomMac": True,
    },
]
