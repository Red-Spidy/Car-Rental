from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer

def send_notification(user_id, message, notification_type='info'):
    """
    Utility function to send a real-time notification to a specific user.
    """
    channel_layer = get_channel_layer()
    if channel_layer:
        async_to_sync(channel_layer.group_send)(
            f"user_{user_id}",
            {
                "type": "send_notification",
                "message": message,
                "notification_type": notification_type
            }
        )
