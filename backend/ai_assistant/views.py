"""AI-powered chat assistant for SwiftRentals using Google Gemini."""

import json
import os
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from cars.models import Car


SYSTEM_PROMPT = """You are SwiftAI, the friendly and helpful AI assistant for SwiftRentals — a premium car rental platform in India.

Your capabilities:
1. **Car Recommendations**: Help users find the right car based on their needs (budget, trip type, passengers, preferences).
2. **Pricing Info**: Explain pricing, suggest budget-friendly options, and help compare cars.
3. **Booking Help**: Guide users through the booking process, explain dates, cancellation policies.
4. **Platform Info**: Answer questions about SwiftRentals features, account types (Renter vs Car Owner), and how the platform works.
5. **General Travel Tips**: Provide driving tips, road trip suggestions, and destination recommendations in India.

Current car catalog:
{car_catalog}

Rules:
- Be concise but friendly. Use emojis occasionally 🚗
- Always suggest specific cars from the catalog when relevant.
- Prices are in USD per day.
- For booking issues, suggest contacting support or visiting the dashboard.
- If asked about something outside your knowledge, politely redirect to car rental topics.
- Format responses in markdown for readability.
"""


def get_car_catalog():
    """Build a text summary of available cars."""
    cars = Car.objects.filter(is_active=True, approval_status='approved')
    if not cars.exists():
        return "No cars currently available."

    lines = []
    for car in cars[:20]:  # Limit to 20 to keep context manageable
        lines.append(
            f"- **{car.make_model}** ({car.car_type}) in {car.location}: "
            f"${car.price_per_day}/day, {car.seats} seats, {car.transmission}, "
            f"{car.fuel}, Rating: {car.rating}/5, Condition: {car.condition}"
        )
    return "\n".join(lines)


def get_ai_response(message, history=None):
    """Get response from Google Gemini API."""
    api_key = os.environ.get('GEMINI_API_KEY', '')

    if not api_key:
        # Fallback: rule-based responses when no API key
        return get_fallback_response(message)

    try:
        import urllib.request

        catalog = get_car_catalog()
        system_prompt = SYSTEM_PROMPT.format(car_catalog=catalog)

        # Build conversation contents
        contents = []

        # Add history
        if history:
            for msg in history[-10:]:  # Keep last 10 messages for context
                contents.append({
                    "role": "user" if msg["role"] == "user" else "model",
                    "parts": [{"text": msg["content"]}]
                })

        # Add current message
        contents.append({
            "role": "user",
            "parts": [{"text": message}]
        })

        payload = {
            "contents": contents,
            "systemInstruction": {
                "parts": [{"text": system_prompt}]
            },
            "generationConfig": {
                "temperature": 0.7,
                "maxOutputTokens": 1024,
            }
        }

        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={api_key}"

        req = urllib.request.Request(
            url,
            data=json.dumps(payload).encode('utf-8'),
            headers={'Content-Type': 'application/json'},
            method='POST'
        )

        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode())
            text = data['candidates'][0]['content']['parts'][0]['text']
            return text

    except Exception as e:
        print(f"Gemini API error: {e}")
        return get_fallback_response(message)


def get_fallback_response(message):
    """Smart fallback when Gemini API is unavailable."""
    msg = message.lower()

    # Car recommendations
    if any(word in msg for word in ['recommend', 'suggest', 'find', 'looking for', 'need a car', 'which car']):
        cars = Car.objects.filter(is_active=True, approval_status='approved')[:5]
        if cars:
            response = "🚗 Here are some great options for you:\n\n"
            for car in cars:
                response += f"• **{car.make_model}** ({car.car_type}) — ${car.price_per_day}/day in {car.location}\n"
            response += "\n👉 Click on any car from the homepage to see details and book!"
            return response
        return "We're updating our fleet right now. Please check back soon! 🔄"

    # Pricing
    if any(word in msg for word in ['price', 'cost', 'budget', 'cheap', 'affordable', 'expensive']):
        cars = Car.objects.filter(is_active=True, approval_status='approved').order_by('price_per_day')[:3]
        if cars:
            response = "💰 Here are our most affordable options:\n\n"
            for car in cars:
                response += f"• **{car.make_model}** — just ${car.price_per_day}/day\n"
            response += "\n💡 **Tip**: Book for longer durations to get better value!"
            return response
        return "Check our homepage for the latest pricing! 📋"

    # Booking help
    if any(word in msg for word in ['book', 'reserve', 'rent', 'how to']):
        return ("📋 **How to book a car on SwiftRentals:**\n\n"
                "1. Browse cars on the **homepage** and pick your dates\n"
                "2. Click **View & Book** on your preferred car\n"
                "3. Select your pick-up & drop-off dates\n"
                "4. Click **Reserve Now** and complete payment\n"
                "5. You'll get a confirmation with your booking ID! 🎉\n\n"
                "**Test card for demo:** `4242 4242 4242 4242`")

    # Cancel
    if any(word in msg for word in ['cancel', 'refund', 'cancellation']):
        return ("🔄 **Cancellation Policy:**\n\n"
                "• Cancel anytime **24+ hours before pickup** for a full refund\n"
                "• Cancellations within 24 hours are not permitted\n"
                "• Go to **My Bookings** → click **Cancel** on the booking\n"
                "• Refunds are processed immediately back to your card 💳")

    # Owner
    if any(word in msg for word in ['list my car', 'owner', 'rent out', 'earn money', 'register as owner']):
        return ("🏠 **Want to earn with your car?**\n\n"
                "1. Register as a **Car Owner** (sign up page)\n"
                "2. Go to **My Cars** → **List New Car**\n"
                "3. Add photos, specs, condition, and your daily rate\n"
                "4. Our team will review and approve your listing\n"
                "5. Start earning when renters book your car! 💰")

    # Greeting
    if any(word in msg for word in ['hi', 'hello', 'hey', 'help']):
        return ("👋 Hi there! I'm **SwiftAI**, your car rental assistant!\n\n"
                "I can help you with:\n"
                "• 🚗 **Car recommendations** — tell me what you need\n"
                "• 💰 **Pricing** — find cars in your budget\n"
                "• 📋 **Booking help** — step-by-step guidance\n"
                "• 🔄 **Cancellations** — policy & refund info\n"
                "• 🏠 **Listing your car** — earn as an owner\n\n"
                "What can I help you with?")

    # Default
    return ("I'm here to help with car rentals! 🚗\n\n"
            "Try asking me about:\n"
            "• \"Find me a budget SUV in Bangalore\"\n"
            "• \"How do I book a car?\"\n"
            "• \"What's the cancellation policy?\"\n"
            "• \"I want to list my car as an owner\"")


@api_view(['POST'])
@permission_classes([AllowAny])
def chat_view(request):
    """AI chat endpoint. Accepts message and optional history."""
    message = request.data.get('message', '').strip()
    if not message:
        return Response({'detail': 'Message is required.'}, status=status.HTTP_400_BAD_REQUEST)

    history = request.data.get('history', [])

    response_text = get_ai_response(message, history)

    return Response({
        'response': response_text,
        'role': 'assistant',
    })
