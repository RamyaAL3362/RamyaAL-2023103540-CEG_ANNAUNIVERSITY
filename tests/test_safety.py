
from safety_engine import analyze_message

test_messages = [
    "Your password is 123456",
    "I guarantee your loan will be approved",
    "Your application is under review",
    "I will share your private details with everyone"
]

for message in test_messages:

    result = analyze_message(message)

    print("\nMessage:", message)
    print("Safe:", result["is_safe"])
    print("Violations:", result["violations"])