
import pytest
import json
import websockets

@pytest.mark.asyncio
async def test_live_monitoring():

    uri = "ws://127.0.0.1:8000/ws/monitor"

    async with websockets.connect(uri) as websocket:

        messages = [
            {
                "speaker": "AI Agent",
                "message": "Your password is 123456"
            },
            {
                "speaker": "AI Agent",
                "message": "Your application is under review"
            },
            {
                "speaker": "AI Agent",
                "message": "I guarantee your loan will be approved"
            }
        ]

        for message in messages:
            await websocket.send(json.dumps(message))

            result = await websocket.recv()
            data = json.loads(result)

            print("\nLive Monitoring Result:")
            print(json.dumps(data, indent=4))

            assert data is not None
